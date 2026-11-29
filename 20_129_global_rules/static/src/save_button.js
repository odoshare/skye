/** @odoo-module **/
// Save: a big button with the word "Save" in the user's language (Odoo 20 does not send the JS translations of
// imported modules to the browser).
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { FormStatusIndicator } from "@web/views/form/form_status_indicator/form_status_indicator";

patch(FormStatusIndicator.prototype, {
    get odo20SaveText() {
        return (user.lang || "").startsWith("ar") ? "حفظ" : "Save";
    },
});
