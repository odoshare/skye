/*
 * Skye footer (20_054_footer): "Managed by <website>" + contact (phone inside Saudi Arabia, e-mail) under the
 * screens, in the user's language, tinted with the colour of the open tile (--odo20-new). Website, phone and e-mail
 * come from the current company (Settings > General Settings > Program footer); an empty value hides its part.
 * Owl 3 (Odoo 20).
 */
import { Component, onWillStart, proxy } from "@odoo/owl";
import { user } from "@web/core/user";
import { useService } from "@web/core/utils/hooks";
import { WebClient } from "@web/webclient/webclient";

// Texts by the user's language (Odoo 20 does not send the JS translations of imported modules to the browser)
const TEXTS = {
    ar: { before: "يُدار بواسطة", contact: "للتواصل من داخل السعودية:", orEmail: "أو راسلنا على", mail: "راسلنا على" },
    en: { before: "Managed by", contact: "Contact from inside Saudi Arabia:", orEmail: "or email", mail: "Email" },
};

export class Odo20Footer extends Component {
    static template = "20_054_footer.Footer";

    setup() {
        const orm = useService("orm");
        this.isArabic = (user.lang || "").startsWith("ar");
        this.text = TEXTS[this.isArabic ? "ar" : "en"];
        this.state = proxy({ site: "", phone: "", email: "" });
        onWillStart(async () => {
            try {
                const [c] = await orm.read("res.company", [user.activeCompany.id], [
                    "x_odo20_footer_site",
                    "x_odo20_footer_phone",
                    "x_odo20_footer_email",
                ]);
                this.state.site = (c.x_odo20_footer_site || "").trim();
                this.state.phone = (c.x_odo20_footer_phone || "").trim();
                this.state.email = (c.x_odo20_footer_email || "").trim();
            } catch {
                // fields not readable: no footer
            }
        });
    }

    get siteUrl() {
        const s = this.state.site;
        return /^https?:\/\//.test(s) ? s : `https://${s}`;
    }
    get siteLabel() {
        return this.state.site.replace(/^https?:\/\//, "").replace(/\/$/, "");
    }
    get visible() {
        return !!(this.state.site || this.state.phone || this.state.email);
    }
}

WebClient.components = { ...WebClient.components, Odo20Footer };
