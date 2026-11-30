/** @odoo-module **/
/*
 * Customer / vendor screen: no browser history list under the fields (name, city, street, phone...). Odoo sets
 * autocomplete="off", which Chrome ignores on the fields it takes for a name or an address; an unknown value
 * ("chrome-off") makes it show nothing. Also on the fields drawn later (a new bank account line).
 */
import { onMounted, onWillUnmount } from "@odoo/owl";
import { patch } from "@web/core/utils/patch";
import { FormController } from "@web/views/form/form_controller";

const SELECTOR = ".o_odo20_partform input:not([type=radio]):not([type=checkbox]):not([type=file]), .o_odo20_partform textarea";

function noAutofill(root) {
    for (const el of root.querySelectorAll(SELECTOR)) {
        if (el.getAttribute("autocomplete") !== "chrome-off") {
            el.setAttribute("autocomplete", "chrome-off");
        }
    }
}

patch(FormController.prototype, {
    setup() {
        super.setup(...arguments);
        if (this.props.resModel !== "res.partner") {
            return;
        }
        let observer = null;
        onMounted(() => {
            const el = document.querySelector(".o_action_manager .o_form_view") || document.body;
            noAutofill(el);
            observer = new MutationObserver(() => noAutofill(el));
            observer.observe(el, { childList: true, subtree: true });
        });
        onWillUnmount(() => observer && observer.disconnect());
    },
});
