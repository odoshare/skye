/** @odoo-module **/
/*
 * 350 · Vendor Dashboard: the vendor screen as in Skye 17. Owl 3 (Odoo 20). Self-contained (same code as the other
 * section modules, with its own names: o_odo20_s350, odo20S350...).
 *  - body class o_odo20_s350 while this screen (list or form) is open: the Odoo menu bar of the app is hidden
 *    (section.scss);
 *  - form: "Vendors List" button first; "Save" / "Discard" instead of "New" while the document is new or changed
 *    (class o_odo20_s350_dirty on the form hides "New").
 * Texts follow the user's language (Odoo 20 does not send the JS translations of imported modules to the browser).
 */
import { Component, onWillStart, proxy, signal, useProps, useSubEnv } from "@odoo/owl";
import { View } from "@web/views/view";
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

const ACTIONS = ["account.res_partner_action_supplier"];
const OPEN = "account.res_partner_action_supplier";
const MODEL = "res.partner";
const PREVIEW = null;
const PREFIX = "";
const TEXT = {
    ar: { list: "قائمة الموردين", save: "حفظ", discard: "تجاهل", more: "أوامر إضافية", preview: "معاينة", duplicate: "إنشاء نسخة مطابقة", prints: "المطبوعات" },
    en: { list: "Vendors List", save: "Save", discard: "Discard", more: "More Actions", preview: "Preview", duplicate: "Duplicate", prints: "Prints" },
};
const tx = () => TEXT[(user.lang || "").startsWith("ar") ? "ar" : "en"];
const SEC_COLOR = "#1864AB";

function isSection(controller) {
    const root = controller.model && controller.model.root;
    const ctx = controller.props.context || {};
    if (controller.env.inDialog || controller.props.resModel !== MODEL || !root || !root.data) {
        return false;
    }
    return !!(ctx.res_partner_search_mode === "supplier");
}

// ---------------- the screen is open: body class ----------------
registry.category("services").add("odo20_s350_section", {
    dependencies: ["action"],
    start(env, { action }) {
        const update = () => {
            const c = action.currentController;
            const a = (c && c.action) || {};
            const form = document.querySelector(".o_action_manager .o_odo20_s350_form");
            const page = document.querySelector(".o_action_manager .o_odo20_s350_settings");
            const on = ACTIONS.includes(a.xml_id) || !!form || !!page;
            document.body.classList.toggle("o_odo20_s350", on);
            // colour of the screen for the theme (20_051_tiles): the colour of this section's tile, also when the
            // screen is opened without its tile (a smart button, a link...); SEC_COLOR when no tile opens it
            const d = document.body.dataset;
            if (on && d.odo20SecNum !== "350") {
                d.odo20SecNum = "350";
                d.odo20SecColor = SEC_COLOR;
                d.odo20SecAction = tileActionId;
                env.bus.trigger("ODO20:SECTION-COLOR");
            } else if (!on && d.odo20SecNum === "350") {
                delete d.odo20SecNum;
                delete d.odo20SecColor;
                delete d.odo20SecAction;
                env.bus.trigger("ODO20:SECTION-COLOR");
            }
        };
        // id of the action of this section's tile (its colour as set in "Interface Shortcuts")
        let tileActionId = "";
        action.loadAction(ACTIONS[0]).then((act) => {
            tileActionId = String((act && act.id) || "");
            if (document.body.dataset.odo20SecNum === "350") {
                document.body.dataset.odo20SecAction = tileActionId;
                env.bus.trigger("ODO20:SECTION-COLOR");
            }
        }).catch(() => {});
        env.bus.addEventListener("ACTION_MANAGER:UI-UPDATED", update);
    },
});

// ---------------- the form: buttons of the control panel ----------------
patch(FormController.prototype, {
    setup() {
        super.setup(...arguments);
        this.odo20S350Action = useService("action");
    },
    get className() {
        const cls = super.className;
        if (!isSection(this)) {
            return cls;
        }
        return { ...cls, o_odo20_s350_form: true, o_odo20_s350_dirty: this.odo20S350Dirty };
    },
    get odo20S350() {
        return isSection(this);
    },
    get odo20S350Dirty() {
        const p = this.statusIndicator && this.statusIndicator.props();
        return !!(p && (p.isNew || p.isDirty));
    },
    get odo20S350Text() {
        return tx();
    },
    odo20S350OpenList() {
        return this.odo20S350Action.doAction(OPEN, { clearBreadcrumbs: true });
    },
});
