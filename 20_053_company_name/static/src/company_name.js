/*
 * Skye company name (20_053_company_name): name of the current company in the white header, before the systray.
 * Owl 3 (Odoo 20).
 */
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
import { NavBar } from "@web/webclient/navbar/navbar";

patch(NavBar.prototype, {
    get odo20CompanyName() {
        return (user.activeCompany && user.activeCompany.name) || "";
    },
});
