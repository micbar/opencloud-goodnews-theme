import { useEffect, useState } from "react";

export type NewsImage = { large: string; small: string };
export type NewsItem = {
    title: string;
    url: string;
    teaser: string;
    date: Date | undefined;
    image?: NewsImage;
};
/** One language edition of the news. */
export type NewsEdition = { lang: "de" | "en"; feedUrl: string; imagesUrl: string; siteUrl: string };
export type News = { edition: NewsEdition; items: NewsItem[] };
export type Notice = { level: "info" | "warning" | "error"; text: string; link?: string };
export type ServiceStatus = "up" | "maintenance" | "down";

const TIMEOUT_MS = 8000;
/** Pictures are optional, so they may only hold up the headlines briefly. */
const IMAGES_TIMEOUT_MS = 2500;
const MAX_ITEMS = 10;

async function get(url: string, signal: AbortSignal, timeoutMs = TIMEOUT_MS) {
    return fetch(url, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]),
        credentials: "omit",
    });
}

/** Feed text is only ever used as plain text. DOMParser documents are inert: no scripts, no image loads. */
function htmlToText(html: string): string {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const text = (doc.querySelector("p") ?? doc.body).textContent ?? "";
    return text.replace(/\s+/g, " ").trim();
}

/** Only https links to the credited site, so a tampered feed can't send people elsewhere from a login page. */
function safeUrl(raw: string, siteUrl: string): string | undefined {
    try {
        const url = new URL(raw.trim());
        const host = new URL(siteUrl).hostname.replace(/^www\./, "");
        const ok = url.protocol === "https:" && (url.hostname === host || url.hostname.endsWith(`.${host}`));
        return ok ? url.href : undefined;
    } catch {
        return undefined;
    }
}

export function parseFeed(xml: string, siteUrl: string): NewsItem[] {
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.querySelector("parsererror")) throw new Error("Feed is not valid XML");

    return [...doc.querySelectorAll("channel > item")]
        .flatMap(item => {
            const read = (tag: string) => item.querySelector(`:scope > ${tag}`)?.textContent ?? "";
            const title = htmlToText(read("title"));
            const url = safeUrl(read("link"), siteUrl);
            if (!title || !url) return [];
            const date = new Date(read("pubDate"));
            return [
                {
                    title,
                    url,
                    teaser: htmlToText(read("description")),
                    date: Number.isNaN(date.getTime()) ? undefined : date,
                },
            ];
        })
        .slice(0, MAX_ITEMS);
}

type WpSize = { source_url?: unknown } | undefined;
type WpPost = {
    link?: unknown;
    _embedded?: { "wp:featuredmedia"?: { media_details?: { sizes?: Record<string, WpSize> } }[] };
};

/** Article link → pictures, rewritten to load through the proxy so visitors never contact the news site. */
export function parseImages(raw: unknown, siteUrl: string, imagesUrl: string): Map<string, NewsImage> {
    const images = new Map<string, NewsImage>();
    if (!Array.isArray(raw)) return images;
    const base = new URL("news-images/", new URL(imagesUrl, window.location.href)).href;
    // Relative to the site: the English edition keeps its pictures under /en/wp-content/uploads/.
    const uploadsPath = new URL("wp-content/uploads/", siteUrl).pathname;

    const proxied = (size: WpSize) => {
        const url = typeof size?.source_url === "string" ? safeUrl(size.source_url, siteUrl) : undefined;
        const path = url && new URL(url).pathname;
        return path?.startsWith(uploadsPath) ? base + path.slice(uploadsPath.length) : undefined;
    };

    for (const post of raw as WpPost[]) {
        const link = typeof post?.link === "string" ? safeUrl(post.link, siteUrl) : undefined;
        const sizes = post?._embedded?.["wp:featuredmedia"]?.[0]?.media_details?.sizes;
        const small = proxied(sizes?.thumbnail);
        const large = proxied(sizes?.medium_large) ?? small;
        if (link && small && large) images.set(link, { small, large });
    }
    return images;
}

async function loadImages(imagesUrl: string, siteUrl: string, signal: AbortSignal): Promise<Map<string, NewsImage>> {
    if (!imagesUrl) return new Map();
    try {
        const res = await get(imagesUrl, signal, IMAGES_TIMEOUT_MS);
        return res.ok ? parseImages(await res.json(), siteUrl, imagesUrl) : new Map();
    } catch {
        return new Map();
    }
}

async function loadEdition(edition: NewsEdition, signal: AbortSignal): Promise<News> {
    const { feedUrl, imagesUrl, siteUrl } = edition;
    const loadingImages = loadImages(imagesUrl, siteUrl, signal);
    const res = await get(feedUrl, signal);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = parseFeed(await res.text(), siteUrl);
    if (items.length === 0) throw new Error("Feed has no usable articles");
    const images = await loadingImages;
    return { edition, items: items.map(i => ({ ...i, image: images.get(i.url) })) };
}

/** Shows the first edition that loads, so German news still appears if the English feed is unavailable. */
export function useNews(editions: NewsEdition[]): News | "loading" | "error" {
    const [state, setState] = useState<News | "loading" | "error">("loading");
    // Callers build the list while rendering, so compare it by value.
    const key = JSON.stringify(editions);
    useEffect(() => {
        const ctrl = new AbortController();
        const load = async () => {
            for (const edition of JSON.parse(key) as NewsEdition[]) {
                try {
                    const news = await loadEdition(edition, ctrl.signal);
                    if (!ctrl.signal.aborted) setState(news);
                    return;
                } catch {
                    if (ctrl.signal.aborted) return;
                }
            }
            setState("error");
        };
        void load();
        return () => ctrl.abort();
    }, [key]);
    return state;
}

export function parseNotice(raw: unknown, lang: "de" | "en", now = Date.now()): Notice | undefined {
    if (typeof raw !== "object" || raw === null) return undefined;
    const n = raw as Record<string, unknown>;
    const texts = n.text as string | Record<string, string> | undefined;
    const text = typeof texts === "string" ? texts : (texts?.[lang] ?? texts?.de ?? texts?.en);
    if (typeof text !== "string" || !text.trim()) return undefined;
    if (typeof n.from === "string" && now < Date.parse(n.from)) return undefined;
    if (typeof n.until === "string" && now > Date.parse(n.until)) return undefined;
    return {
        level: n.level === "warning" || n.level === "error" ? n.level : "info",
        text: text.trim(),
        link: typeof n.link === "string" && n.link.startsWith("https://") ? n.link : undefined,
    };
}

export function useNotice(url: string, lang: "de" | "en"): Notice | undefined {
    const [raw, setRaw] = useState<unknown>();
    useEffect(() => {
        if (!url) return;
        const ctrl = new AbortController();
        get(url, ctrl.signal)
            .then(async res => {
                if (res.ok) setRaw(await res.json());
            })
            .catch(() => undefined);
        return () => ctrl.abort();
    }, [url]);
    return parseNotice(raw, lang);
}

/**
 * The proxy answers 502/504 when OpenCloud itself is unreachable. Anything else that goes
 * wrong (proxy not deployed, network) tells us nothing about OpenCloud, so we show nothing.
 */
export function useServiceStatus(url: string): ServiceStatus | undefined {
    const [status, setStatus] = useState<ServiceStatus>();
    useEffect(() => {
        if (!url) return;
        const ctrl = new AbortController();
        get(url, ctrl.signal)
            .then(async res => {
                if (res.status >= 502 && res.status <= 504) return setStatus("down");
                if (!res.ok) return;
                const body = (await res.json()) as { installed?: unknown; maintenance?: unknown };
                if (body.installed === undefined) return;
                setStatus(String(body.maintenance) === "true" ? "maintenance" : "up");
            })
            .catch(() => undefined);
        return () => ctrl.abort();
    }, [url]);
    return status;
}
