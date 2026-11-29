/*
 * Skye language switcher (20_058_lang_switcher). Language menu in the top bar, right after the apps button (before the company name).
 *  - Toggler: flag of the current language + badge (AR, EN, FR ...). The flag of each language is chosen
 *    in Settings > Languages > language (x_odo20_flag: automatic, a built-in flag, the image of the language
 *    form (Odoo's "flag_image"), or none); automatic: ar -> Saudi
 *    Arabia, en_US -> USA, en_GB -> UK ... (see autoFlag). No flag -> globe icon.
 *  - Menu: every active language (res.lang), flag + native name, current one ticked.
 *  - Click: writes the user's own "lang" (a field every user may change on himself) and reloads.
 *  - Administrators: "Add a language" (install wizard) and "Manage languages".
 * Fixed texts follow the user's language (TEXTS.ar / TEXTS.en). Owl 3 (Odoo 20).
 */
import { Component, onWillStart, proxy } from "@odoo/owl";
import { user } from "@web/core/user";
import { NavBar } from "@web/webclient/navbar/navbar";
import { useService } from "@web/core/utils/hooks";
import { browser } from "@web/core/browser/browser";
import { Dropdown } from "@web/core/dropdown/dropdown";
import { DropdownItem } from "@web/core/dropdown/dropdown_item";

const TEXTS = {
    ar: {
        title: "لغة الواجهة",
        tooltip: "تغيير اللغة",
        add: "إضافة لغة",
        manage: "إدارة اللغات",
        current: "الحالية",
    },
    en: {
        title: "Interface language",
        tooltip: "Change language",
        add: "Add a language",
        manage: "Manage languages",
        current: "Current",
    },
};

// Native names for the most common languages; others use the name stored in Odoo
const NATIVE = {
    ar: "العربية",
    en: "English",
    fr: "Français",
    de: "Deutsch",
    es: "Español",
    it: "Italiano",
    pt: "Português",
    tr: "Türkçe",
    ur: "اردو",
    fa: "فارسی",
    hi: "हिन्दी",
    zh: "中文",
    ru: "Русский",
};

// Flags shipped with the module (static/src/img/<code>.svg)
const FLAGS = [
    "sa", "eg", "ae", "kw", "qa", "bh", "om", "jo", "iq", "sy", "lb", "ps", "ye", "sd", "ly", "tn", "dz", "ma",
    "us", "gb", "au", "ca", "in", "fr", "de", "es", "it", "tr", "pk",
];
const BASE_FLAG = { ar: "sa", en: "us", fr: "fr", de: "de", es: "es", it: "it", tr: "tr", ur: "pk", hi: "in" };

// Automatic flag: the region of the code if we have its flag (ar_EG -> eg, en_GB -> gb), else the main
// country of the language (ar_001 -> sa, en -> us). False -> no flag (the code badge is shown).
function autoFlag(code) {
    const [base, region] = code.split("_");
    const r = (region || "").toLowerCase();
    if (r && FLAGS.includes(r)) {
        return r;
    }
    return BASE_FLAG[base] || false;
}

function flagUrl(lang) {
    const choice = lang.x_odo20_flag || "auto";
    if (choice === "image") {
        // the image of the language form (Odoo's own "flag_image" field); none uploaded -> automatic
        if (lang.flag_image) {
            return `/web/image/res.lang/${lang.id}/flag_image?unique=${encodeURIComponent(lang.write_date || "")}`;
        }
        const auto = autoFlag(lang.code);
        return auto ? `/20_058_lang_switcher/static/src/img/${auto}.svg` : false;
    }
    if (choice === "none") {
        return false;
    }
    const flag = choice === "auto" ? autoFlag(lang.code) : choice;
    return flag ? `/20_058_lang_switcher/static/src/img/${flag}.svg` : false;
}

function splitName(code, name) {
    // Odoo names look like "Arabic / الْعَرَبيّة" or "English (US)"
    const base = code.split("_")[0];
    const parts = (name || "").split(" / ");
    const native = NATIVE[base] || (parts.length > 1 ? parts[1] : parts[0]);
    const english = parts[0];
    return { native, english };
}

export class Odo20LangSwitcher extends Component {
    static template = "20_058_lang_switcher.LangSwitcher";
    static components = { Dropdown, DropdownItem };

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        // Odoo 20: user.lang is a BCP 47 tag ("ar-001", "en-US"); res.lang codes are "ar_001", "en_US"
        this.current = (user.lang || "en_US").replace("-", "_");
        this.isArabic = this.current.startsWith("ar");
        this.tx = TEXTS[this.isArabic ? "ar" : "en"];
        this.isSystem = !!user.isSystem;
        this.state = proxy({ langs: [], busy: false });
        onWillStart(async () => {
            try {
                const langs = await this.orm.searchRead(
                    "res.lang",
                    [["active", "=", true]],
                    ["code", "name", "x_odo20_flag", "flag_image", "write_date"],
                    { order: "name", context: { bin_size: true } }
                );
                this.state.langs = langs.map(({ code, name, ...rest }) => ({
                    code,
                    flag: flagUrl({ code, ...rest }),
                    id: rest.id,
                    badge: code.split("_")[0].toUpperCase(),
                    region: code.includes("_") ? code.split("_")[1] : "",
                    ...splitName(code, name),
                    dir: /^(ar|fa|ur|he)/.test(code) ? "rtl" : "ltr",
                }));
            } catch {
                this.state.langs = [];
            }
        });
    }

    get currentBadge() {
        return this.current.split("_")[0].toUpperCase();
    }

    get currentFlag() {
        const lang = this.state.langs.find((l) => l.code === this.current);
        return lang ? lang.flag : false;
    }

    get showSecondLine() {
        // "English (US)" under "English" is useful only when two variants of a language are active
        const bases = this.state.langs.map((l) => l.code.split("_")[0]);
        return (lang) => bases.filter((b) => b === lang.code.split("_")[0]).length > 1 || lang.native !== lang.english;
    }

    async switchTo(code) {
        if (code === this.current || this.state.busy) {
            return;
        }
        this.state.busy = true;
        try {
            await this.orm.write("res.users", [user.userId], { lang: code });
            browser.location.reload();
        } finally {
            this.state.busy = false;
        }
    }

    addLanguage() {
        this.action.doAction("base.action_view_base_language_install");
    }

    manageLanguages() {
        this.action.doAction("base.res_lang_act_window");
    }
}

// Shown in the top bar right after the apps button (before the company name): far right in Arabic,
// far left in left-to-right languages (see the web.NavBar extension in lang_switcher.xml)
NavBar.components = { ...NavBar.components, Odo20LangSwitcher };
