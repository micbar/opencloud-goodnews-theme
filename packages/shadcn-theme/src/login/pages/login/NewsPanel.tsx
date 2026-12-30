import { Emblem } from "../../components/layouts/OpenCloudLayout";
import { type NewsEdition, useNews } from "./extras";
import { useLang, useTexts } from "./texts";

const DAY = 86_400_000;

function formatDate(date: Date, lang: string): string {
    const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const days = Math.round((midnight(new Date()) - midnight(date)) / DAY);
    if (days >= 0 && days < 7) return new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(-days, "day");
    return new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" }).format(date);
}

/** `editions` in order of preference: the first one that loads is shown. */
export function NewsPanel({ editions }: { editions: [NewsEdition, ...NewsEdition[]] }) {
    const news = useNews(editions);
    const { siteUrl, lang: newsLang } = typeof news === "string" ? editions[0] : news.edition;
    const lang = useLang();
    const texts = useTexts();
    const siteName = new URL(siteUrl).hostname.replace(/^www\./, "");

    return (
        <aside className="oc-news" aria-labelledby="oc-news-title">
            <Emblem />
            <header>
                <h2 id="oc-news-title">{texts.newsTitle}</h2>
                <p>
                    {texts.newsFrom}{" "}
                    <a href={siteUrl} target="_blank" rel="noopener noreferrer">
                        {siteName}
                        <span className="sr-only"> ({texts.opensInNewTab})</span>
                    </a>
                </p>
            </header>

            {news === "loading" && (
                <div className="oc-news-loading" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                </div>
            )}
            {news === "error" && <p className="oc-news-error">{texts.newsUnavailable}</p>}
            {typeof news !== "string" && (
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the list scrolls, so keyboard users must be able to focus it
                <ol className="oc-news-list" tabIndex={0} aria-labelledby="oc-news-title">
                    {news.items.map((item, i) => (
                        <li key={item.url} data-lead={i === 0 || undefined}>
                            <a href={item.url} target="_blank" rel="noopener noreferrer">
                                {/* Decorative: the headline right next to it is the link text. */}
                                {item.image && (
                                    <img
                                        src={i === 0 ? item.image.large : item.image.small}
                                        alt=""
                                        loading={i === 0 ? "eager" : "lazy"}
                                        onError={e => {
                                            e.currentTarget.hidden = true;
                                        }}
                                    />
                                )}
                                {item.date && (
                                    <time dateTime={item.date.toISOString()}>{formatDate(item.date, lang)}</time>
                                )}
                                <h3 lang={newsLang}>{item.title}</h3>
                                {i === 0 && item.teaser && <p lang={newsLang}>{item.teaser}</p>}
                                <span className="sr-only"> ({texts.opensInNewTab})</span>
                            </a>
                        </li>
                    ))}
                </ol>
            )}
        </aside>
    );
}
