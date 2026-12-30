import { useI18n } from "#/login/i18n.ts";

const de = {
    welcome: "Willkommen zurück",
    welcomeSub: "Ihre Dateien liegen bereit. Ein paar gute Nachrichten gibt es dazu.",
    newsTitle: "Zuerst die guten Nachrichten",
    newsFrom: "Von",
    newsUnavailable: "Die Nachrichten laden gerade nicht. Die Anmeldung funktioniert trotzdem.",
    opensInNewTab: "öffnet in neuem Tab",
    statusUp: "OpenCloud ist erreichbar",
    statusMaintenance: "OpenCloud wird gerade gewartet",
    statusDown: "OpenCloud ist gerade nicht erreichbar",
    more: "Mehr dazu",
};

const en: typeof de = {
    welcome: "Welcome back",
    welcomeSub: "Your files are ready. Here is some good news to go with them.",
    newsTitle: "First, the good news",
    newsFrom: "From",
    newsUnavailable: "The news isn't loading right now. You can still sign in.",
    opensInNewTab: "opens in a new tab",
    statusUp: "OpenCloud is up",
    statusMaintenance: "OpenCloud is under maintenance",
    statusDown: "OpenCloud can't be reached right now",
    more: "Read more",
};

export function useLang(): "de" | "en" {
    const { currentLanguage } = useI18n();
    return currentLanguage.languageTag.toLowerCase().startsWith("de") ? "de" : "en";
}

export function useTexts() {
    return useLang() === "de" ? de : en;
}
