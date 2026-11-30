/** @odoo-module **/
/*
 * «حقول إلزامية ناقصة»: the message names the fields (as the screen labels them, else the field name), and those
 * fields get a red frame (global_rules.scss), on every screen of the program.
 */
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
import { Record } from "@web/model/relational_model/record";

function fieldLabel(record, name) {
    // the label of the screen (<label for="..."> or the column title), else the field name
    const node = document.querySelector(
        `.o_form_view label[for="${name}"], .o_form_view label[for="${name}_0"], .o_list_renderer th[data-name="${name}"]`
    );
    const text = node && node.textContent.replace(/[?؟*]/g, "").trim();
    return text || (record.fields[name] && record.fields[name].string) || name;
}

patch(Record.prototype, {
    _displayInvalidFieldNotification() {
        const names = [...this._invalidFields];
        if (!names.length) {
            return super._displayInvalidFieldNotification(...arguments);
        }
        const ar = (user.lang || "").startsWith("ar");
        const labels = [...new Set(names.map((n) => fieldLabel(this, n)))];
        const title = ar ? "حقول إلزامية ناقصة: " : "Missing required fields: ";
        return this.model.notification.add(title + labels.join(ar ? "، " : ", "), { type: "danger" });
    },
});
