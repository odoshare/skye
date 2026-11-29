/*
 * Skye user menu (20_056_user_menu): the menu of the avatar shows the login email and the database name (info
 * rows), then for system administrators "Settings" and "Apps" (opened as their apps, with their menus), then "Log out".
 * The other items of Odoo (help, shortcuts, preferences, install app...) are removed.
 * Owl 3 (Odoo 20).
 */
import { markup } from "@odoo/owl";
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
import { session } from "@web/session";
import { UserMenu } from "@web/webclient/user_menu/user_menu";

// Labels by the user's language (Odoo 20 does not send the JS translations of imported modules to the browser)
const TEXTS = {
    ar: { login: "بريد الدخول", db: "قاعدة البيانات", settings: "الإعدادات", apps: "التطبيقات", out: "تسجيل الخروج" },
    en: { login: "Login email", db: "Database", settings: "Settings", apps: "Apps", out: "Log out" },
};

// Settings and Apps: opened as their apps (with their menus); the window action if the menu is not found
const ADMIN_ITEMS = [
    { id: "odo20_settings", icon: "settings", menu: "base.menu_administration", action: "base_setup.action_general_configuration" },
    { id: "odo20_apps", icon: "apps", menu: "base.menu_management", action: "base.open_module_tree" },
];

patch(UserMenu.prototype, {
    getElements() {
        const all = super.getElements();
        const logout = all.find((e) => e.id === "logout");
        const T = TEXTS[(user.lang || "").startsWith("ar") ? "ar" : "en"];
        const labels = { odo20_settings: T.settings, odo20_apps: T.apps };
        const info = (id, icon, label, value, sequence) => ({
            type: "item",
            id,
            // markup`` escapes the values
            description: markup`<span class="o_odo20_um_info"><i class="oi" data-icon="${icon}"></i><span><small>${label}</small><b>${value}</b></span></span>`,
            callback: () => {},
            sequence,
        });
        const items = [
            info("odo20_login", "mail", T.login, user.login || "", 0),
            info("odo20_db", "database", T.db, session.db || "", 1),
        ];
        if (user.isSystem || user.isAdmin) {
            const env = this.env;
            ADMIN_ITEMS.forEach((it, i) =>
                items.push({
                    type: "item",
                    id: it.id,
                    description: markup`<span class="o_odo20_um_link"><i class="oi" data-icon="${it.icon}"></i>${labels[it.id]}</span>`,
                    callback: async () => {
                        const menus = env.services.menu;
                        const menu = menus.getAll().find((m) => m.xmlid === it.menu);
                        if (menu) {
                            await menus.selectMenu(menu);
                        } else {
                            await env.services.action.doAction(it.action, { clearBreadcrumbs: true });
                        }
                    },
                    sequence: 2 + i,
                })
            );
        }
        if (logout) {
            items.push({
                ...logout,
                description: markup`<span class="o_odo20_um_out"><i class="oi" data-icon="logout"></i>${T.out}</span>`,
            });
        }
        return items;
    },
});
