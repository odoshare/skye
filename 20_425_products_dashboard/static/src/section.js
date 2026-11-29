/** @odoo-module **/
/*
 * 425 · Products Dashboard: the product screen as in Skye 17. Owl 3 (Odoo 20). Self-contained (same code as the other
 * section modules, with its own names: o_odo20_s425, odo20S425...).
 *  - body class o_odo20_s425 while this screen (list or form) is open: the Odoo menu bar of the app is hidden
 *    (section.scss);
 *  - form: "Products List" button first; "Save" / "Discard" instead of "New" while the document is new or changed
 *    (class o_odo20_s425_dirty on the form hides "New").
 * Texts follow the user's language (Odoo 20 does not send the JS translations of imported modules to the browser).
 */
import { Component, onWillStart, proxy, signal, useProps } from "@odoo/owl";
import { Dropdown } from "@web/core/dropdown/dropdown";
import { DropdownItem } from "@web/core/dropdown/dropdown_item";
import { registry } from "@web/core/registry";
import { user } from "@web/core/user";
import { useService } from "@web/core/utils/hooks";
import { patch } from "@web/core/utils/patch";
import { FormController } from "@web/views/form/form_controller";
import { ListController } from "@web/views/list/list_controller";
import { ControlPanel } from "@web/search/control_panel/control_panel";
import { standardWidgetProps } from "@web/views/widgets/standard_widget_props";

const ACTIONS = ["account.product_product_action_sellable", "product.product_template_action"];
const OPEN = "account.product_product_action_sellable";
const MODEL = "product.template";
const PREVIEW = null;
const PREFIX = "";
const TEXT = {
    ar: { list: "قائمة المنتجات", save: "حفظ", discard: "تجاهل", more: "أوامر إضافية", preview: "معاينة", duplicate: "إنشاء نسخة مطابقة", prints: "المطبوعات" },
    en: { list: "Products List", save: "Save", discard: "Discard", more: "More Actions", preview: "Preview", duplicate: "Duplicate", prints: "Prints" },
};
const tx = () => TEXT[(user.lang || "").startsWith("ar") ? "ar" : "en"];

function isSection(controller) {
    const root = controller.model && controller.model.root;
    const ctx = controller.props.context || {};
    if (controller.env.inDialog || controller.props.resModel !== MODEL || !root || !root.data) {
        return false;
    }
    return !!(true);
}

// ---------------- the screen is open: body class ----------------
registry.category("services").add("odo20_s425_section", {
    dependencies: ["action"],
    start(env, { action }) {
        const update = () => {
            const c = action.currentController;
            const a = (c && c.action) || {};
            const form = document.querySelector(".o_action_manager .o_odo20_s425_form");
            document.body.classList.toggle("o_odo20_s425", ACTIONS.includes(a.xml_id) || !!form);
        };
        env.bus.addEventListener("ACTION_MANAGER:UI-UPDATED", update);
    },
});

// ---------------- the form: buttons of the control panel ----------------
patch(FormController.prototype, {
    setup() {
        super.setup(...arguments);
        this.odo20S425Action = useService("action");
    },
    get className() {
        const cls = super.className;
        if (!isSection(this)) {
            return cls;
        }
        return { ...cls, o_odo20_s425_form: true, o_odo20_s425_dirty: this.odo20S425Dirty };
    },
    get odo20S425() {
        return isSection(this);
    },
    get odo20S425Dirty() {
        const p = this.statusIndicator && this.statusIndicator.props();
        return !!(p && (p.isNew || p.isDirty));
    },
    get odo20S425Text() {
        return tx();
    },
    odo20S425OpenList() {
        return this.odo20S425Action.doAction(OPEN, { clearBreadcrumbs: true });
    },
});
