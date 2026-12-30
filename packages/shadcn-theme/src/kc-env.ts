import type {
    BasePalette,
    FontFamily,
    Layout,
    PrimaryPreset,
    RadiusPreset,
    SidePanelPosition,
} from "./login/theme/ThemeTypes";

export type KcEnv = {
    SHADCN_THEME_LOGO_URL: string;
    SHADCN_THEME_LOGO_DARK_URL: string;
    SHADCN_THEME_LAYOUT: Layout;
    SHADCN_THEME_ASIDE_IMAGE_URL: string;
    SHADCN_THEME_CARD_IMAGE_URL: string;
    SHADCN_THEME_SIDE_PANEL_IMAGE_URL: string;
    SHADCN_THEME_SIDE_PANEL_IMAGE_DARK_URL: string;
    SHADCN_THEME_PRIMARY: PrimaryPreset;
    SHADCN_THEME_BASE: BasePalette;
    SHADCN_THEME_RADIUS: RadiusPreset;
    SHADCN_THEME_FONT: FontFamily;
    SHADCN_THEME_SHOW_PLACEHOLDER: boolean;
    SHADCN_THEME_SHOW_REALM_NAME: boolean;
    SHADCN_THEME_SIDE_PANEL_POSITION: SidePanelPosition;
    SHADCN_THEME_WELCOME_MESSAGE: string;
    SHADCN_EMAIL_PRIMARY_COLOR: string;
    SHADCN_EMAIL_FOREGROUND_COLOR: string;
    SHADCN_EMAIL_LOGO_URL: string;
    /** Same-origin URL of the RSS feed shown next to the login form. Empty hides the news. */
    LOGIN_NEWS_FEED_URL: string;
    /**
     * Same-origin JSON listing each article's picture (WordPress posts with embedded media). The pictures
     * themselves load from "news-images/" next to it. Empty shows the news without pictures.
     */
    LOGIN_NEWS_IMAGES_URL: string;
    /** Site the news is credited to. Only https links to this host are rendered. */
    LOGIN_NEWS_SITE_URL: string;
    /**
     * The same three for the English edition, shown to everyone whose language isn't German.
     * An empty feed URL shows the news above in every language.
     */
    LOGIN_NEWS_FEED_URL_EN: string;
    LOGIN_NEWS_IMAGES_URL_EN: string;
    LOGIN_NEWS_SITE_URL_EN: string;
    /** JSON file with an operator notice. Empty disables it. */
    LOGIN_NOTICE_URL: string;
    /** Proxied OpenCloud /status.php. Empty disables the status line. */
    LOGIN_STATUS_URL: string;
};

export const KC_ENV_DEFAULTS = {
    SHADCN_THEME_LOGO_URL: "%BASE_URL%/opencloud-teal.svg",
    SHADCN_THEME_LOGO_DARK_URL: "%BASE_URL%/opencloud-lilac.svg",
    SHADCN_THEME_LAYOUT: "opencloud",
    SHADCN_THEME_ASIDE_IMAGE_URL: "",
    SHADCN_THEME_CARD_IMAGE_URL: "",
    SHADCN_THEME_SIDE_PANEL_IMAGE_URL: "",
    SHADCN_THEME_SIDE_PANEL_IMAGE_DARK_URL: "",
    SHADCN_THEME_PRIMARY: "opencloud",
    SHADCN_THEME_BASE: "opencloud",
    SHADCN_THEME_RADIUS: "medium",
    SHADCN_THEME_FONT: "inter",
    SHADCN_THEME_SHOW_PLACEHOLDER: true,
    SHADCN_THEME_SHOW_REALM_NAME: false,
    SHADCN_THEME_SIDE_PANEL_POSITION: "right",
    SHADCN_THEME_WELCOME_MESSAGE: "",
    SHADCN_EMAIL_PRIMARY_COLOR: "#20434f",
    SHADCN_EMAIL_FOREGROUND_COLOR: "#ffffff",
    SHADCN_EMAIL_LOGO_URL: "opencloud-logo.png",
    LOGIN_NEWS_FEED_URL: "/login-extras/news.xml",
    LOGIN_NEWS_IMAGES_URL: "/login-extras/news-images.json",
    LOGIN_NEWS_SITE_URL: "https://goodnews.eu/",
    LOGIN_NEWS_FEED_URL_EN: "/login-extras/en/news.xml",
    LOGIN_NEWS_IMAGES_URL_EN: "/login-extras/en/news-images.json",
    LOGIN_NEWS_SITE_URL_EN: "https://goodnews.eu/en/",
    LOGIN_NOTICE_URL: "/login-extras/notice.json",
    LOGIN_STATUS_URL: "/login-extras/status",
} as const satisfies KcEnv;

export type KcEnvName = keyof KcEnv;

/**
 * Typed value → the string Keycloak stores in `theme.properties` / env vars.
 * The single write-side conversion: used for Keycloakify's `environmentVariables`
 * defaults and by the editor when it bakes a config into properties.
 */
export function serializeKcEnvValue(value: KcEnv[KcEnvName]): string {
    return typeof value === "boolean" ? String(value) : value;
}

function parseBoolean(raw: string, fallback: boolean): boolean {
    if (raw === "true") return true;
    if (raw === "false") return false;
    return fallback;
}

/**
 * Keycloak's raw string properties → typed {@link KcEnv}. The single read-side
 * conversion. Booleans accept exactly `"true"` / `"false"`; anything else
 * (missing, empty, typo) falls back to the default in {@link KC_ENV_DEFAULTS}.
 * Enum-like keys are passed through as-is; their validation lives in
 * `login/theme/ThemeUtils.ts`.
 */
export function parseKcEnv(properties: Record<KcEnvName, string>): KcEnv {
    return {
        ...properties,
        SHADCN_THEME_SHOW_PLACEHOLDER: parseBoolean(
            properties.SHADCN_THEME_SHOW_PLACEHOLDER,
            KC_ENV_DEFAULTS.SHADCN_THEME_SHOW_PLACEHOLDER,
        ),
        SHADCN_THEME_SHOW_REALM_NAME: parseBoolean(
            properties.SHADCN_THEME_SHOW_REALM_NAME,
            KC_ENV_DEFAULTS.SHADCN_THEME_SHOW_REALM_NAME,
        ),
    } as KcEnv;
}

/** The shape Keycloakify's `environmentVariables` option expects. */
export const kcEnvironmentVariables = (Object.keys(KC_ENV_DEFAULTS) as KcEnvName[]).map(name => ({
    name,
    default: serializeKcEnvValue(KC_ENV_DEFAULTS[name]),
}));
