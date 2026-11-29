/**
 * Skye branding in the back end (20_059_branding):
 *  - default dialog title "Skye" (Arabic: "سكاي") instead of "Odoo";
 *  - error / warning dialog titles: "Odoo Server Error" -> "Skye Server Error" ...;
 *  - user menu items pointing to odoo.com (help / documentation / support / Odoo.com account) are removed.
 * The browser tab: Odoo 20 shows the screen name only, its default title comes from the page (web_templates.xml).
 * Owl 3 (Odoo 20).
 */
import { t } from "@odoo/owl";
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
import { registry } from "@web/core/registry";
import { dialogProps } from "@web/core/dialog/dialog";
import {
    ErrorDialog,
    ClientErrorDialog,
    NetworkErrorDialog,
    RPCErrorDialog,
    WarningDialog,
    RedirectWarningDialog,
    SessionExpiredDialog,
} from "@web/core/errors/error_dialogs";

const IS_AR = (user.lang || document.documentElement.lang || "").startsWith("ar");
const BRAND = IS_AR ? "سكاي" : "Skye";

function rebrand(value) {
    if (value === undefined || value === null) {
        return value;
    }
    return String(value)
        .replace(/Odoo/g, "Skye")
        .replace(/[أا]ودو/g, "سكاي");
}

/** Lazy string (like Odoo's translated strings): rebranded when displayed, after translations load. */
class BrandedString extends String {
    constructor(source) {
        super("");
        this.source = source;
    }
    valueOf() {
        return rebrand(this.source);
    }
    toString() {
        return this.valueOf();
    }
}

// Default title of every dialog ("Odoo"): Odoo 20 dialogs read their props schema (dialogProps)
dialogProps.title = t.string().optional(BRAND);

// Error dialogs: class titles
for (const Cls of [ErrorDialog, ClientErrorDialog, NetworkErrorDialog, SessionExpiredDialog]) {
    if (Object.prototype.hasOwnProperty.call(Cls, "title") && Cls.title) {
        Cls.title = new BrandedString(Cls.title);
    }
}

// Error dialogs: titles computed per error
patch(RPCErrorDialog.prototype, {
    inferTitle() {
        super.inferTitle(...arguments);
        if (this.title) {
            this.title = rebrand(this.title);
        }
    },
});
patch(WarningDialog.prototype, {
    inferTitle() {
        return rebrand(super.inferTitle(...arguments));
    },
});
patch(RedirectWarningDialog.prototype, {
    setup() {
        super.setup(...arguments);
        this.title = rebrand(this.title);
    },
});

// User menu: no links to odoo.com
const userMenu = registry.category("user_menuitems");
for (const key of ["documentation", "support", "odoo_account"]) {
    if (userMenu.contains(key)) {
        userMenu.remove(key);
    }
}
