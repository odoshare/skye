/** 20_059_branding: "Program link" (Settings > Companies and the company form, administrators only).
 *  The direct link of this database: <address of the site>/odoo?db=<database>, with a copy button and a WhatsApp
 *  share button. Built in the browser (address in use + database of the session), nothing stored. */
import { Component, useProps } from "@odoo/owl";
import { browser } from "@web/core/browser/browser";
import { registry } from "@web/core/registry";
import { session } from "@web/session";
import { user } from "@web/core/user";
import { useService } from "@web/core/utils/hooks";
import { standardWidgetProps } from "@web/views/widgets/standard_widget_props";

const isAr = () => (user.lang || "").startsWith("ar");
const T = (ar, en) => (isAr() ? ar : en);

export class SkyeAppLink extends Component {
    static template = "20_059_branding.SkyeAppLink";
    props = useProps(standardWidgetProps);

    setup() {
        this.notification = useService("notification");
    }

    get T() {
        return T;
    }

    get url() {
        return `${browser.location.origin}/odoo?db=${encodeURIComponent(session.db || "")}`;
    }

    async copy() {
        const text = this.url;
        try {
            await browser.navigator.clipboard.writeText(text);
        } catch {
            // no clipboard API (page not in https): the old way
            const area = document.createElement("textarea");
            area.value = text;
            document.body.appendChild(area);
            area.select();
            document.execCommand("copy");
            area.remove();
        }
        this.notification.add(T("تم نسخ الرابط", "Link copied"), { type: "success" });
    }

    shareWhatsApp() {
        const message = `${T("رابط البرنامج", "Program link")}: ${this.url}`;
        browser.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
    }
}

registry.category("view_widgets").add("skye_app_link", { component: SkyeAppLink });
