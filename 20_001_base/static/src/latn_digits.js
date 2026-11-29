/*
 * English (Latin) digits everywhere, also in Arabic: Odoo's localization service sets luxon's numbering system to
 * "arab" for Arabic (dates "١ نوفمبر"); this service starts right after it and sets it back to "latn"
 * (dates of lists, forms, filters, calendars...).
 */
import { registry } from "@web/core/registry";

registry.category("services").add("odo20_latn_digits", {
    dependencies: ["localization"],
    start() {
        luxon.Settings.defaultNumberingSystem = "latn";
    },
});
