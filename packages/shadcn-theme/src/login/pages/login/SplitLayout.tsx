import type { ReactNode } from "react";

import { resolveAssetUrl } from "#/lib/resolveAssetUrl";
import { useKcEnv } from "#/login/useKcEnv.ts";

import { OpenCloudLayout } from "../../components/layouts/OpenCloudLayout";
import { type NewsEdition, useNotice, useServiceStatus } from "./extras";
import { NewsPanel } from "./NewsPanel";
import { useLang, useTexts } from "./texts";

export function SplitLayout({ content }: { content: ReactNode }) {
    const {
        SHADCN_THEME_LOGO_URL,
        SHADCN_THEME_LOGO_DARK_URL,
        LOGIN_NEWS_FEED_URL,
        LOGIN_NEWS_IMAGES_URL,
        LOGIN_NEWS_SITE_URL,
        LOGIN_NEWS_FEED_URL_EN,
        LOGIN_NEWS_IMAGES_URL_EN,
        LOGIN_NEWS_SITE_URL_EN,
        LOGIN_NOTICE_URL,
        LOGIN_STATUS_URL,
    } = useKcEnv();
    const lang = useLang();
    const texts = useTexts();
    const notice = useNotice(LOGIN_NOTICE_URL, lang);
    const status = useServiceStatus(LOGIN_STATUS_URL);

    const editions: [NewsEdition, ...NewsEdition[]] = [
        {
            lang: "de",
            feedUrl: LOGIN_NEWS_FEED_URL,
            imagesUrl: LOGIN_NEWS_IMAGES_URL,
            siteUrl: LOGIN_NEWS_SITE_URL,
        },
    ];
    if (lang !== "de" && LOGIN_NEWS_FEED_URL_EN) {
        editions.unshift({
            lang: "en",
            feedUrl: LOGIN_NEWS_FEED_URL_EN,
            imagesUrl: LOGIN_NEWS_IMAGES_URL_EN,
            siteUrl: LOGIN_NEWS_SITE_URL_EN,
        });
    }

    const logoUrl = resolveAssetUrl(SHADCN_THEME_LOGO_URL);

    return (
        <OpenCloudLayout
            content={content}
            logoUrl={logoUrl}
            logoDarkUrl={resolveAssetUrl(SHADCN_THEME_LOGO_DARK_URL) || logoUrl}
            notice={
                notice && (
                    <output className="oc-notice" data-level={notice.level}>
                        {notice.text}
                        {notice.link && (
                            <>
                                {" "}
                                <a href={notice.link} target="_blank" rel="noopener noreferrer">
                                    {texts.more}
                                    <span className="sr-only"> ({texts.opensInNewTab})</span>
                                </a>
                            </>
                        )}
                    </output>
                )
            }
            footer={
                <output className="oc-status">
                    {status && (
                        <span data-status={status}>
                            {
                                {
                                    up: texts.statusUp,
                                    maintenance: texts.statusMaintenance,
                                    down: texts.statusDown,
                                }[status]
                            }
                        </span>
                    )}
                </output>
            }
            panel={LOGIN_NEWS_FEED_URL ? <NewsPanel editions={editions} /> : undefined}
        />
    );
}
