import { assert } from "tsafe/assert";

import { SocialProviders } from "#/login/components/socialProviders/SocialProviders.tsx";
import { useI18n } from "#/login/i18n.ts";
import { useKcContext } from "#/login/KcContext.ts";
import { useKcEnv } from "#/login/useKcEnv.ts";

import { Template } from "../../components/Template";
import { Form } from "./Form";
import { Info } from "./Info";
import { SplitLayout } from "./SplitLayout";
import { useTexts } from "./texts";

export function Page() {
    const { kcContext } = useKcContext();
    assert(kcContext.pageId === "login.ftl");

    const { msgStr } = useI18n();
    const texts = useTexts();
    const { SHADCN_THEME_WELCOME_MESSAGE } = useKcEnv();

    return (
        <Template
            displayMessage={!kcContext.messagesPerField.existsError("username", "password")}
            documentTitle={msgStr("loginAccountTitle")}
            renderLayout={content => <SplitLayout content={content} />}
            headerNode={
                <>
                    <span className="oc-welcome">{texts.welcome}</span>
                    <span className="oc-welcome-sub">{SHADCN_THEME_WELCOME_MESSAGE.trim() || texts.welcomeSub}</span>
                </>
            }
            displayInfo={
                kcContext.realm.password && kcContext.realm.registrationAllowed && !kcContext.registrationDisabled
            }
            infoNode={<Info />}
            socialProvidersNode={kcContext.realm.password && kcContext.social !== undefined && <SocialProviders />}
        >
            <Form />
        </Template>
    );
}
