/** @odoo-module **/
/*
 * Dates in numbers everywhere (Wael 2026-12-01): 01/12/2026 (day/month/year, read left to right) instead of Odoo 20's
 * readable form («1 ديسمبر», "Dec 1"), in the date boxes, the lists, the kanban cards...
 * The pattern is the date format of the language (Settings > Languages), set to %d/%m/%Y by default
 * (data/date_format.xml): changing it there changes it everywhere.
 */
import { registry } from "@web/core/registry";
import { patch } from "@web/core/utils/patch";
import { DateTimeField } from "@web/views/fields/datetime/datetime_field";

patch(DateTimeField.prototype, {
    getFormattedValue(valueIndex) {
        return super.getFormattedValue(valueIndex, true);
    },
});

const formatters = registry.category("formatters");
for (const type of ["date", "datetime"]) {
    const original = formatters.get(type);
    const numeric = (value, options = {}) => original(value, { ...options, numeric: true });
    numeric.extractOptions = original.extractOptions;
    formatters.add(type, numeric, { force: true });
}
