import type { ReactNode } from "react";

import { TemplateTopBar } from "../Template/TemplateTopBar";

import "./split.css";

/** The OpenCloud emblem from the stock theme's background artwork. */
export function Emblem() {
    return (
        <svg className="oc-emblem" viewBox="1530 515 464 600" aria-hidden="true">
            <path d="M1530.500 707.500V649.500L1762 516L1993.500 649.500V707.500L1762 574Z" />
            <path d="M1530.500 924.500V982.500L1762 1116L1993.500 982.500V924.500L1762 1058Z" />
            <path d="M1646 752.500L1671 738.500L1762 790.500L1852.500 738L1877.500 752V781.500L1787 834V939L1762 953.500L1737 939V834.500L1646 782Z" />
        </svg>
    );
}

/** Form on the left, teal panel on the right. The login page fills the panel with news. */
export function OpenCloudLayout(props: {
    content: ReactNode;
    logoUrl: string | undefined;
    logoDarkUrl: string | undefined;
    notice?: ReactNode;
    footer?: ReactNode;
    /** `undefined` shows the plain branded panel, `null` shows none. */
    panel?: ReactNode;
}) {
    const { content, logoUrl, logoDarkUrl, notice, footer, panel } = props;

    return (
        <div className="oc-split" data-panel={panel === null ? "off" : "on"}>
            <div className="oc-login">
                <TemplateTopBar align="end" />
                <main className="oc-login-main">
                    {logoUrl && <img src={logoUrl} alt="OpenCloud" className="oc-logo dark:hidden" />}
                    {logoDarkUrl && <img src={logoDarkUrl} alt="OpenCloud" className="oc-logo hidden dark:block" />}
                    {notice}
                    {content}
                </main>
                {footer}
            </div>
            {panel === undefined ? (
                <div className="oc-panel" aria-hidden="true">
                    <Emblem />
                </div>
            ) : (
                panel
            )}
        </div>
    );
}
