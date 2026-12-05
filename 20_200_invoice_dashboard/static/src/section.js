/** @odoo-module **/
/*
 * 200 · Invoice Dashboard: the sales invoice screen as in Skye 17. Owl 3 (Odoo 20). Self-contained (same code as the other
 * section modules, with its own names: o_odo20_s200, odo20S200...).
 *  - body class o_odo20_s200 while this screen (list or form) is open: the Odoo menu bar of the app is hidden
 *    (section.scss);
 *  - form: "Invoices List" button first; "Save" / "Discard" instead of "New" while the document is new or changed
 *    (class o_odo20_s200_dirty on the form hides "New"), "More Actions" menu.
 * Texts follow the user's language (Odoo 20 does not send the JS translations of imported modules to the browser).
 */
import { Component, onWillStart, proxy, signal, useProps, useSubEnv } from "@odoo/owl";
import { View } from "@web/views/view";
import { FormViewDialog } from "@web/views/view_dialogs/form_view_dialog";
import { makeContext } from "@web/core/context";
import { Domain } from "@web/core/domain";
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

const ACTIONS = ["account.action_move_out_invoice_type"];
const OPEN = "account.action_move_out_invoice_type";
const MODEL = "account.move";
const PREVIEW = "preview_invoice";
const PREFIX = ["20_202_", "20_205_", "20_206_", "20_207_"];   // the Skye invoice designs 1, 2, 3, 4
const TEXT = {
    ar: { list: "قائمة الفواتير", save: "حفظ", discard: "تجاهل", more: "أوامر إضافية", preview: "معاينة", duplicate: "إنشاء نسخة مطابقة", prints: "المطبوعات" },
    en: { list: "Invoices List", save: "Save", discard: "Discard", more: "More Actions", preview: "Preview", duplicate: "Duplicate", prints: "Prints" },
};
const tx = () => TEXT[(user.lang || "").startsWith("ar") ? "ar" : "en"];
const SEC_COLOR = "#2B8A3E";

function isSection(controller) {
    const root = controller.model && controller.model.root;
    const ctx = controller.props.context || {};
    if (controller.env.inDialog || controller.props.resModel !== MODEL || !root || !root.data) {
        return false;
    }
    return !!(root.data.move_type === "out_invoice");
}

// ---------------- the screen is open: body class ----------------
registry.category("services").add("odo20_s200_section", {
    dependencies: ["action"],
    start(env, { action }) {
        const update = () => {
            const c = action.currentController;
            const a = (c && c.action) || {};
            const form = document.querySelector(".o_action_manager .o_odo20_s200_form");
            const page = document.querySelector(".o_action_manager .o_odo20_s200_settings");
            const on = ACTIONS.includes(a.xml_id) || !!form || !!page;
            document.body.classList.toggle("o_odo20_s200", on);
            // colour of the screen for the theme (20_051_tiles): the colour of this section's tile, also when the
            // screen is opened without its tile (a smart button, a link...); SEC_COLOR when no tile opens it
            const d = document.body.dataset;
            if (on && d.odo20SecNum !== "200") {
                d.odo20SecNum = "200";
                d.odo20SecColor = SEC_COLOR;
                d.odo20SecAction = tileActionId;
                env.bus.trigger("ODO20:SECTION-COLOR");
            } else if (!on && d.odo20SecNum === "200") {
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
            if (document.body.dataset.odo20SecNum === "200") {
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
        this.odo20S200Action = useService("action");
    },
    get className() {
        const cls = super.className;
        if (!isSection(this)) {
            return cls;
        }
        return { ...cls, o_odo20_s200_form: true, o_odo20_s200_dirty: this.odo20S200Dirty };
    },
    get odo20S200() {
        return isSection(this);
    },
    get odo20S200Dirty() {
        const p = this.statusIndicator && this.statusIndicator.props();
        return !!(p && (p.isNew || p.isDirty));
    },
    get odo20S200Text() {
        return tx();
    },
    odo20S200OpenList() {
        return this.odo20S200Action.doAction(OPEN, { clearBreadcrumbs: true });
    },
});

// ---------------- "More Actions" menu ----------------
export class Odo20S200MoreActions extends Component {
    static template = "20_200_invoice_dashboard.MoreActions";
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
        if (PREFIX.length && reports.length) {
            const names = await this.orm.read("ir.actions.report", reports.map((r) => r.id), ["report_name"]);
            const ok = new Set(names.filter((n) => PREFIX.some((x) => String(n.report_name || "").startsWith(x))).map((n) => n.id));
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
registry.category("view_widgets").add("odo20_s200_more_actions", { component: Odo20S200MoreActions });

// ---------------- gear of the list (before the view switcher): opens the settings page of the section ----------------
// Shown to the users with the permission GEAR_GROUP (section permissions). In the colour of the document.
const GEAR_GROUP = "20_201_invoice_permissions.g_si_list_gear";
const SETTINGS_TAG = "odo20_s200_settings";
// tabs of the settings page: each one is the settings form of an action (another module), inside the page
const SETTINGS_TABS = [
    {
        "key": "print",
        "icon": "print",
        "action": "20_202_invoice_layout.action_x_odo20_invoice_settings",
        "ar": {
            "label": "الطباعة",
            "design": "فاتورة ضريبية 1",
            "title": "إعدادات الطباعة",
            "note": "تنطبق الإعدادات نفسها على فاتورة مرتجع المبيعات.",
            "missing": "ثبّت وحدة تصميم الطباعة 20_202_invoice_layout لتظهر إعداداتها هنا."
        },
        "en": {
            "label": "Print",
            "design": "Tax Invoice 1",
            "title": "Print settings",
            "note": "The same settings apply to the sales return.",
            "missing": "Install the print layout module 20_202_invoice_layout to see its settings here."
        }
    },
    {
        "key": "print2",
        "icon": "print",
        "optional": true,
        "group": "print",
        "action": "20_205_invoice_layout_2.action_x_odo20_invoice2_settings",
        "ar": {
            "label": "الطباعة",
            "design": "فاتورة ضريبية 2",
            "title": "إعدادات الطباعة",
            "note": "تنطبق الإعدادات نفسها على فاتورة مرتجع المبيعات.",
            "missing": ""
        },
        "en": {
            "label": "Print",
            "design": "Tax Invoice 2",
            "title": "Print settings",
            "note": "The same settings apply to the sales return.",
            "missing": ""
        }
    },
    {
        "key": "print3",
        "icon": "print",
        "optional": true,
        "group": "print",
        "action": "20_206_invoice_layout_3.action_x_odo20_invoice3_settings",
        "ar": {
            "label": "الطباعة",
            "design": "فاتورة ضريبية 3",
            "title": "إعدادات الطباعة",
            "note": "تنطبق الإعدادات نفسها على فاتورة مرتجع المبيعات.",
            "missing": ""
        },
        "en": {
            "label": "Print",
            "design": "Tax Invoice 3",
            "title": "Print settings",
            "note": "The same settings apply to the sales return.",
            "missing": ""
        }
    },
    {
        "key": "print4",
        "icon": "print",
        "optional": true,
        "group": "print",
        "action": "20_207_invoice_layout_4.action_x_odo20_invoice4_settings",
        "ar": {
            "label": "الطباعة",
            "design": "فاتورة ضريبية 4",
            "title": "إعدادات الطباعة",
            "note": "تنطبق الإعدادات نفسها على فاتورة مرتجع المبيعات.",
            "missing": ""
        },
        "en": {
            "label": "Print",
            "design": "Tax Invoice 4",
            "title": "Print settings",
            "note": "The same settings apply to the sales return.",
            "missing": ""
        }
    },
    {
        "key": "discount",
        "icon": "percent",
        "action": "20_153_sales_discount.action_disc_cfg_200",
        "ar": {
            "label": "الخصم",
            "title": "إعدادات الخصم",
            "note": "اختر طريقة الخصم التي تظهر في فاتورة المبيعات: نسبة أو قيمة، على البند وعلى الإجمالي. ويظهر للمستخدم النوع الذي يملك صلاحيته.",
            "missing": "ثبّت وحدة الخصم 20_153_sales_discount لتظهر إعداداتها هنا."
        },
        "en": {
            "label": "Discount",
            "title": "Discount settings",
            "note": "Choose the way of the discount shown in the documents: percent or amount, on the line and on the total.",
            "missing": "Install the module 20_153_sales_discount to see its settings here."
        }
    },
    {
        "key": "fields",
        "icon": "visibility",
        "action": "20_203_invoice_options.action_si_opt_fields",
        "ar": {
            "label": "الحقول الظاهرة",
            "title": "الحقول الظاهرة في فاتورة المبيعات",
            "note": "اختر الحقول التي تظهر في فاتورة المبيعات.",
            "missing": "ثبّت وحدة خيارات فاتورة المبيعات 20_203_invoice_options لتظهر إعداداتها هنا."
        },
        "en": {
            "label": "Shown boxes",
            "title": "Boxes shown on the sales invoice",
            "note": "Choose the boxes shown on the sales invoice.",
            "missing": "Install the module 20_203_invoice_options to see its settings here."
        }
    },
    {
        "key": "defaults",
        "icon": "tune",
        "action": "20_203_invoice_options.action_si_opt_defaults",
        "ar": {
            "label": "القيم الافتراضية",
            "title": "القيم الافتراضية في فاتورة المبيعات",
            "note": "القيم الافتراضية وما لا يمكن تغييره في فاتورة المبيعات. ولا يغيّر المستخدم أي قيمة إلا إذا كانت غير مقفلة هنا وكان يملك صلاحيتها.",
            "missing": "ثبّت وحدة خيارات فاتورة المبيعات 20_203_invoice_options لتظهر إعداداتها هنا."
        },
        "en": {
            "label": "Default values",
            "title": "Default values of the sales invoice",
            "note": "Default values and what cannot be changed on the sales invoice. A user changes a value only when it is not locked here and he has its permission.",
            "missing": "Install the module 20_203_invoice_options to see its settings here."
        }
    },
    {
        "key": "uom",
        "icon": "deployed_code",
        "action": "20_079_units.action_x_odo20_uom_settings",
        "ar": {
            "label": "وحدات القياس",
            "title": "وحدات القياس",
            "note": "الإعدادات نفسها في عروض الأسعار وفواتير المبيعات والمشتريات وفواتير المشتريات: أي تعديل هنا يظهر في الجميع.",
            "missing": "ثبّت وحدة وحدات القياس 20_079_units لتظهر إعداداتها هنا."
        },
        "en": {
            "label": "Units of Measure",
            "title": "Units of Measure",
            "note": "The same settings in Quotations, Sales Invoices, Purchases and Purchase Invoices: a change here shows everywhere.",
            "missing": "Install the module 20_079_units to see its settings here."
        }
    },
    {
        "key": "terms",
        "icon": "event_available",
        "action": "account.action_payment_term_form",
        "view": "list",
        // numbered permissions of the Accounts tab (20_451_accounting_permissions): 916 create, 917 edit; the server
        // also refuses them (and 918 delete) whatever the screen
        "perms": { "create": "20_451_accounting_permissions.g_acc_term_create", "edit": "20_451_accounting_permissions.g_acc_term_edit" },
        "ar": {
            "label": "شروط السداد",
            "title": "شروط السداد",
            "note": "شروط السداد نفسها الموجودة في الحسابات، وتظهر أيضًا في عروض الأسعار وفواتير المبيعات وفواتير المشتريات: أي تعديل هنا يظهر في الجميع. اضغط على الشرط لفتحه.",
            "missing": "شروط السداد غير متاحة لك."
        },
        "en": {
            "label": "Payment Terms",
            "title": "Payment Terms",
            "note": "The same payment terms as in Accounts, also in Quotations, Sales Invoices and Purchase Invoices: a change here shows everywhere. Click a term to open it.",
            "missing": "The payment terms are not available to you."
        }
    }
];
const GEAR_TEXT = {
    ar: {
        settings: "الإعدادات", title: "إعدادات فاتورة المبيعات", back: "رجوع", save: "حفظ", saved: "تم الحفظ",
        print: "الطباعة", printTitle: "إعدادات الطباعة", printNote: "تنطبق الإعدادات نفسها على فاتورة مرتجع المبيعات.",
        missing: "ثبّت وحدة تصميم الطباعة 20_202_invoice_layout لتظهر إعداداتها هنا.",
    },
    en: {
        settings: "Settings", title: "Invoice Settings", back: "Back", save: "Save", saved: "Saved",
        print: "Print", printTitle: "Print settings", printNote: "The same settings apply to the sales return.",
        missing: "Install the print layout module 20_202_invoice_layout to see its settings here.",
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

export class Odo20S200Gear extends Component {
    static template = "20_200_invoice_dashboard.Gear";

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
    get odo20S200Gear() {
        if (!this.env.config || this.env.config.viewType !== "list" || this.env.inDialog) {
            return false;
        }
        const sm = this.env.searchModel;
        if (!sm || sm.resModel !== MODEL) {
            return false;
        }
        const ctx = sm.globalContext || {};
        return !!(ctx.default_move_type === "out_invoice");
    },
});
ControlPanel.components = { ...ControlPanel.components, Odo20S200Gear };

// ---------------- the settings page of the section ----------------
// Tabs on the side; the first one is "Print": the settings form of the print layout of the section, inside the page.
// Saved by the "Save" button of the page, and when leaving the page.
patch(FormController.prototype, {
    setup() {
        super.setup(...arguments);
        if (this.env.odo20S200Host) {
            this.env.odo20S200Host.form = this;
        }
    },
});

export class Odo20S200Settings extends Component {
    static template = "20_200_invoice_dashboard.Settings";
    static components = { View };

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.notification = useService("notification");
        this.dialog = useService("dialog");
        this.text = gtx();
        this.host = { form: null };
        useSubEnv({ odo20S200Host: this.host });
        this.tabsDef = SETTINGS_TABS;
        this.state = proxy({ tab: SETTINGS_TABS[0].key, ready: false, allowed: true, forms: {}, listKey: 0 });
        onWillStart(async () => {
            this.state.allowed = await loadGearAllowed(this.orm);
            for (const tab of SETTINGS_TABS) {
                try {
                    const act = await this.action.loadAction(tab.action);
                    if (tab.view === "list") {
                        this.state.forms[tab.key] = await this.odo20ListTab(tab, act);
                        continue;
                    }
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
    get allTabs() {
        // a tab of an optional module (the invoice designs 2 and 3) only when it is installed
        return this.tabsDef
            .filter((t) => !t.optional || !this.state.ready || this.state.forms[t.key])
            .map((t) => ({ key: t.key, icon: t.icon, group: t.group || false, ...t[this.lang] }));
    }
    get tabs() {
        // the invoice designs 2 and 3 are not tabs of their own: they are chosen inside "Print" (Wael 2026-12-05)
        return this.allTabs.filter((t) => !t.group);
    }
    get current() {
        return this.allTabs.find((t) => t.key === this.state.tab) || this.tabs[0];
    }
    /** the invoice designs installed, chosen at the top of the "Print" page (only when there are several) */
    get designs() {
        const cur = this.current;
        const group = cur.group || cur.key;
        const list = this.allTabs.filter((t) => t.key === group || t.group === group);
        return list.length > 1 ? list.map((t) => ({ key: t.key, label: t.design || t.label })) : [];
    }
    get currentForm() {
        return this.state.forms[this.state.tab] || null;
    }
    /** a tab showing a list (Odoo's own screen, e.g. the payment terms): its view props, the records open in a window */
    async odo20ListTab(tab, act) {
        const context = makeContext([user.context, act.context || {}]);
        const domain = act.domain ? new Domain(act.domain).toList(context) : [];
        const views = act.views || [];
        const list = views.find(([, type]) => type === "list") || [false, "list"];
        const form = views.find(([, type]) => type === "form");
        const searchId = (act.search_view_id && act.search_view_id[0]) || false;
        // permissions (Skye numbered permissions, 20_451_accounting_permissions): without the group, no "New" and the record
        // opens read-only (a user whose permissions are not switched on has all the groups; administrators always can)
        const can = async (xmlid) => {
            if (!xmlid || user.isSystem) {
                return true;
            }
            try {
                return await user.hasGroup(xmlid);
            } catch {
                return true; // the permissions module is not installed
            }
        };
        const perms = tab.perms || {};
        const resModel = act.res_model;
        // and Odoo's own rights stay the limit (e.g. a salesman without accounting rights reads only)
        const canCreate = (await can(perms.create)) && (await user.checkAccessRight(resModel, "create"));
        const canEdit = (await can(perms.edit)) && (await user.checkAccessRight(resModel, "write"));
        const formId = form ? form[0] : false;
        const props = {
            resModel,
            type: "list",
            views: [[list[0], "list"], [searchId, "search"]],
            context,
            domain,
            display: { controlPanel: {} },
            className: "o_odo20_secset_list",
            selectRecord: (resId) => this.odo20OpenRecord(resModel, resId, formId, context, !canEdit),
            createRecord: () => this.odo20OpenRecord(resModel, false, formId, context, false),
        };
        if (list[0]) {
            props.viewId = list[0];
        }
        return { view: "list", props, noCreate: !canCreate };
    }
    odo20OpenRecord(resModel, resId, viewId, context, readonly) {
        this.dialog.add(FormViewDialog, {
            resModel,
            resId: resId || false,
            viewId,
            context,
            readonly,
            preventEdit: readonly,
            canExpand: false,
            title: this.current.title,
            onRecordSaved: () => {
                this.state.listKey++;
            },
        });
    }
    get viewProps() {
        const p = this.currentForm;
        if (p.view === "list") {
            return p.props;
        }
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
registry.category("actions").add(SETTINGS_TAG, Odo20S200Settings);
