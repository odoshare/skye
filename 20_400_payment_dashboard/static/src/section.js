/** @odoo-module **/
/*
 * 400 · Payment Dashboard: the payment voucher screen as in Skye 17. Owl 3 (Odoo 20). Self-contained (same code as the other
 * section modules, with its own names: o_odo20_s400, odo20S400...).
 *  - body class o_odo20_s400 while this screen (list or form) is open: the Odoo menu bar of the app is hidden
 *    (section.scss);
 *  - form: "Payment Vouchers List" button first; "Save" / "Discard" instead of "New" while the document is new or changed
 *    (class o_odo20_s400_dirty on the form hides "New"), "More Actions" menu.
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

const ACTIONS = ["account.action_account_payments_payable"];
const OPEN = "account.action_account_payments_payable";
const MODEL = "account.payment";
const PREVIEW = null;
const PREFIX = "20_377_";
const TEXT = {
    ar: { list: "قائمة سندات الصرف", save: "حفظ", discard: "تجاهل", more: "أوامر إضافية", preview: "معاينة", duplicate: "إنشاء نسخة مطابقة", prints: "المطبوعات" },
    en: { list: "Payment Vouchers List", save: "Save", discard: "Discard", more: "More Actions", preview: "Preview", duplicate: "Duplicate", prints: "Prints" },
};
const tx = () => TEXT[(user.lang || "").startsWith("ar") ? "ar" : "en"];
const SEC_COLOR = "#212529";

function isSection(controller) {
    const root = controller.model && controller.model.root;
    const ctx = controller.props.context || {};
    if (controller.env.inDialog || controller.props.resModel !== MODEL || !root || !root.data) {
        return false;
    }
    return !!(root.data.payment_type === "outbound");
}

// ---------------- the screen is open: body class ----------------
registry.category("services").add("odo20_s400_section", {
    dependencies: ["action"],
    start(env, { action }) {
        const update = () => {
            const c = action.currentController;
            const a = (c && c.action) || {};
            const form = document.querySelector(".o_action_manager .o_odo20_s400_form");
            const page = document.querySelector(".o_action_manager .o_odo20_s400_settings");
            const on = ACTIONS.includes(a.xml_id) || !!form || !!page;
            document.body.classList.toggle("o_odo20_s400", on);
            // colour of the screen for the theme (20_051_tiles): the colour of this section's tile, also when the
            // screen is opened without its tile (a smart button, a link...); SEC_COLOR when no tile opens it
            const d = document.body.dataset;
            if (on && d.odo20SecNum !== "400") {
                d.odo20SecNum = "400";
                d.odo20SecColor = SEC_COLOR;
                d.odo20SecAction = tileActionId;
                env.bus.trigger("ODO20:SECTION-COLOR");
            } else if (!on && d.odo20SecNum === "400") {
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
            if (document.body.dataset.odo20SecNum === "400") {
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
        this.odo20S400Action = useService("action");
    },
    get className() {
        const cls = super.className;
        if (!isSection(this)) {
            return cls;
        }
        return { ...cls, o_odo20_s400_form: true, o_odo20_s400_dirty: this.odo20S400Dirty };
    },
    get odo20S400() {
        return isSection(this);
    },
    get odo20S400Dirty() {
        const p = this.statusIndicator && this.statusIndicator.props();
        return !!(p && (p.isNew || p.isDirty));
    },
    get odo20S400Text() {
        return tx();
    },
    odo20S400OpenList() {
        return this.odo20S400Action.doAction(OPEN, { clearBreadcrumbs: true });
    },
});

// ---------------- "More Actions" menu ----------------
export class Odo20S400MoreActions extends Component {
    static template = "20_400_payment_dashboard.MoreActions";
    static components = { Dropdown, DropdownItem };
    props = useProps({ ...standardWidgetProps });

    setup() {
        this.root = signal.ref();
        this.orm = useService("orm");
        this.action = useService("action");
        this.text = tx();
        this.hasPreview = !!PREVIEW;
        this.state = proxy({ prints: [] });
    }
    async beforeOpen() {
        const bindings = await this.orm.call("ir.actions.actions", "get_bindings", [MODEL]);
        let reports = (bindings && bindings.report) || [];
        // the Skye prints of this document (PREFIX) when installed, else Odoo's prints
        let skye = [];
        if (PREFIX && reports.length) {
            const names = await this.orm.read("ir.actions.report", reports.map((r) => r.id), ["report_name"]);
            const ok = new Set(names.filter((n) => String(n.report_name || "").startsWith(PREFIX)).map((n) => n.id));
            skye = reports.filter((r) => ok.has(r.id));
        }
        if (skye.length) {
            reports = skye;
        }
        this.state.prints = reports.map((r) => ({ id: r.id, name: r.name }));
    }
    async saved() {
        const record = this.props.record;
        if (record.isNew || record.dirty) {
            if ((await record.save()) === false) {
                return null;
            }
        }
        return record.resId;
    }
    async preview() {
        const id = await this.saved();
        if (id) {
            const act = await this.orm.call(MODEL, PREVIEW, [[id]]);
            if (act) {
                await this.action.doAction(act);
            }
        }
    }
    async duplicate() {
        if (await this.saved()) {
            await this.props.record.duplicate();
        }
    }
    async print(report) {
        const id = await this.saved();
        if (id) {
            await this.action.doAction(report.id, {
                additionalContext: { active_id: id, active_ids: [id], active_model: MODEL },
            });
        }
    }
}
registry.category("view_widgets").add("odo20_s400_more_actions", { component: Odo20S400MoreActions });

// ---------------- gear of the list (before the view switcher): opens the settings page of the section ----------------
// Shown to the users with the permission GEAR_GROUP (section permissions). In the colour of the document.
const GEAR_GROUP = "20_376_voucher_permissions.g_pay_list_gear";
const SETTINGS_TAG = "odo20_s400_settings";
// tabs of the settings page: each one is the settings form of an action (another module), inside the page
const SETTINGS_TABS = [
    {
        "key": "print",
        "icon": "print",
        "action": "20_377_voucher_layout.action_x_odo20_voucher_settings",
        "ar": {
            "label": "الطباعة",
            "title": "إعدادات الطباعة",
            "note": "نفس إعدادات طباعة سند القبض.",
            "missing": "ثبّت وحدة تصميم الطباعة 20_377_voucher_layout لتظهر إعداداتها هنا."
        },
        "en": {
            "label": "Print",
            "title": "Print settings",
            "note": "The same print settings as the receipt voucher.",
            "missing": "Install the print layout module 20_377_voucher_layout to see its settings here."
        }
    },
    {
        "key": "defaults",
        "icon": "tune",
        "action": "20_378_voucher_options.action_pv_opt_out",
        "ar": {
            "label": "القيم الافتراضية",
            "title": "القيم الافتراضية في سند الصرف",
            "note": "جهة الصرف وطريقة الدفع الافتراضيتان، وما لا يمكن تغييره. ولا يغيّر المستخدم أي قيمة إلا إذا كانت غير مقفلة هنا وكان يملك صلاحيتها.",
            "missing": "ثبّت وحدة خيارات السندات 20_378_voucher_options لتظهر إعداداتها هنا."
        },
        "en": {
            "label": "Default values",
            "title": "Default values of the payment voucher",
            "note": "Default journal and payment method, and what cannot be changed. A user changes a value only when it is not locked here and he has its permission.",
            "missing": "Install the module 20_378_voucher_options to see its settings here."
        }
    }
];
const GEAR_TEXT = {
    ar: {
        settings: "الإعدادات", title: "إعدادات سند الصرف", back: "رجوع", save: "حفظ", saved: "تم الحفظ",
        print: "الطباعة", printTitle: "إعدادات الطباعة", printNote: "نفس إعدادات طباعة سند القبض.",
        missing: "ثبّت وحدة تصميم الطباعة 20_377_voucher_layout لتظهر إعداداتها هنا.",
    },
    en: {
        settings: "Settings", title: "Payment Settings", back: "Back", save: "Save", saved: "Saved",
        print: "Print", printTitle: "Print settings", printNote: "The same print settings as the receipt voucher.",
        missing: "Install the print layout module 20_377_voucher_layout to see its settings here.",
    },
};
const gtx = () => GEAR_TEXT[(user.lang || "").startsWith("ar") ? "ar" : "en"];
let gearAllowed = null;

async function loadGearAllowed(orm) {
    if (gearAllowed === null) {
        // the permission of the section; users without Skye permissions (not enabled) keep the full access of Odoo
        const [granted, rec] = await Promise.all([
            user.hasGroup(GEAR_GROUP).catch(() => false),
            orm.read("res.users", [user.userId], ["x_odo20_perm_enabled"]).catch(() => null),
        ]);
        gearAllowed = granted || !(rec && rec[0] && rec[0].x_odo20_perm_enabled);
    }
    return gearAllowed;
}

export class Odo20S400Gear extends Component {
    static template = "20_400_payment_dashboard.Gear";

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.text = gtx();
        this.allowed = gearAllowed;
        onWillStart(async () => {
            this.allowed = await loadGearAllowed(this.orm);
        });
    }
    open() {
        this.action.doAction({ type: "ir.actions.client", tag: SETTINGS_TAG, name: this.text.title });
    }
}

patch(ControlPanel.prototype, {
    get odo20S400Gear() {
        if (!this.env.config || this.env.config.viewType !== "list" || this.env.inDialog) {
            return false;
        }
        const sm = this.env.searchModel;
        if (!sm || sm.resModel !== MODEL) {
            return false;
        }
        const ctx = sm.globalContext || {};
        return !!(ctx.default_payment_type === "outbound");
    },
});
ControlPanel.components = { ...ControlPanel.components, Odo20S400Gear };

// ---------------- the settings page of the section ----------------
// Tabs on the side; the first one is "Print": the settings form of the print layout of the section, inside the page.
// Saved by the "Save" button of the page, and when leaving the page.
patch(FormController.prototype, {
    setup() {
        super.setup(...arguments);
        if (this.env.odo20S400Host) {
            this.env.odo20S400Host.form = this;
        }
    },
});

export class Odo20S400Settings extends Component {
    static template = "20_400_payment_dashboard.Settings";
    static components = { View };

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.notification = useService("notification");
        this.text = gtx();
        this.host = { form: null };
        useSubEnv({ odo20S400Host: this.host });
        this.tabsDef = SETTINGS_TABS;
        this.state = proxy({ tab: SETTINGS_TABS[0].key, ready: false, allowed: true, forms: {} });
        onWillStart(async () => {
            this.state.allowed = await loadGearAllowed(this.orm);
            for (const tab of SETTINGS_TABS) {
                try {
                    const act = await this.action.loadAction(tab.action);
                    const views = act.views || [];
                    const form = views.find((v) => v[1] === "form");
                    this.state.forms[tab.key] = {
                        resModel: act.res_model,
                        resId: act.res_id || false,
                        viewId: form ? form[0] : false,
                        context: act.context || {},
                    };
                } catch {
                    this.state.forms[tab.key] = null;
                }
            }
            this.state.ready = true;
        });
    }
    get lang() {
        return (user.lang || "").startsWith("ar") ? "ar" : "en";
    }
    get tabs() {
        return this.tabsDef.map((t) => ({ key: t.key, icon: t.icon, ...t[this.lang] }));
    }
    get current() {
        return this.tabs.find((t) => t.key === this.state.tab) || this.tabs[0];
    }
    get currentForm() {
        return this.state.forms[this.state.tab] || null;
    }
    get viewProps() {
        const p = this.currentForm;
        return {
            type: "form",
            resModel: p.resModel,
            resId: p.resId,
            viewId: p.viewId,
            context: p.context,
            display: { controlPanel: false },
            __beforeLeave__: this.env.__beforeLeave__,
            className: "o_odo20_secset_form",
        };
    }
    async selectTab(key) {
        // the form of the tab left is saved first
        const form = this.host.form;
        const root = form && form.model && form.model.root;
        if (root && root.isDirty) {
            await root.save();
        }
        this.host.form = null;
        this.state.tab = key;
    }
    async save() {
        const form = this.host.form;
        const root = form && form.model && form.model.root;
        if (root && (await root.save())) {
            this.notification.add(this.text.saved, { type: "success" });
        }
    }
    back() {
        if (this.env.config && this.env.config.historyBack) {
            this.env.config.historyBack();
        } else {
            this.action.doAction(OPEN, { clearBreadcrumbs: true });
        }
    }
}
registry.category("actions").add(SETTINGS_TAG, Odo20S400Settings);
