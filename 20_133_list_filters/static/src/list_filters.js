/*
 * Skye list filters (20_133_list_filters): "Filter by" and "Group by" menus in the control panel of the documents
 * lists, list and kanban (they replace Odoo's filter menu at the end of the search bar):
 * - Sales / purchase invoices and returns: Filter by My invoices / Draft / Posted / Not paid / Paid (+ ZATCA sent /
 *   not sent on sales, when the ZATCA status field is known); Group by Salesperson (User) / Customer (Vendor) /
 *   Status (+ E-invoicing status).
 * - Receipts / payment vouchers (account.payment): My vouchers / Draft / Posted / Paid; Group by Customer/Vendor /
 *   Journal / Status.
 * - Quotations (sale.order): Period (Today / Current month / Current year, on the order date) / My quotations /
 *   Quotations / Sales orders; Group by Salesperson / Customer.
 * - Customers / vendors (res.partner): Companies / Individuals; Group by Salesperson / City.
 * - Every documents list (also sales orders / purchase orders): Period Today / Week / Month / Year on the date of
 *   the document (weeks start on Sunday).
 * A menu with nothing in it is not shown.
 * Items of the same section are combined with OR, sections with AND (Odoo search rules); they appear as facets in
 * the search bar like any filter. A star next to every item pins it to the user's account for this screen (applied
 * automatically when the screen opens): one ir.filters record of the user named "odo20_pins".
 * Texts follow the user's language. Owl 3 (Odoo 20).
 */
import { Component, onMounted, onWillStart, proxy } from "@odoo/owl";
import { Dropdown } from "@web/core/dropdown/dropdown";
import { DropdownItem } from "@web/core/dropdown/dropdown_item";
import { user } from "@web/core/user";
import { useBus, useService } from "@web/core/utils/hooks";
import { patch } from "@web/core/utils/patch";
import { ControlPanel } from "@web/search/control_panel/control_panel";
import { serializeDate, serializeDateTime } from "@web/core/l10n/dates";

// Texts by the user's language (Odoo 20 does not send the JS translations of imported modules to the browser)
const TEXTS = {
    ar: {
        filterBy: "تصفية حسب", groupBy: "تجميع حسب", clear: "مسح الكل",
        mine: "فواتيري", draft: "مسودة", posted: "مُرحّلة", notPaid: "غير مدفوع", paid: "مدفوع",
        zatcaNot: "لم يتم الإرسال للزكاة", zatcaSent: "تم الإرسال للزكاة",
        zatcaUnknown: "حدِّد حقل حالة الزكاة من إعدادات الشركة",
        salesperson: "مندوب المبيعات", customer: "العميل", vendor: "المورد", buyer: "المستخدم", status: "الحالة",
        einvoice: "حالة الفوترة الإلكترونية",
        sections: { period: "الفترة", mine: "المستخدم", state: "حالة الفاتورة", payment: "السداد", zatca: "الزكاة", vstate: "حالة السند", qtype: "نوع المستند", ptype: "النوع", ptype2: "نوع المستند", billing: "الفواتير" },
        myOrders: "أوامري", toInvoice: "بانتظار الفاتورة", myPurchases: "مشترياتي", rfqNew: "طلبات عروض جديدة",
        rfqSent: "طلبات مرسلة", pOrders: "أوامر الشراء", waitingBills: "بانتظار فاتورة المورد", billsReceived: "تم استلام الفاتورة",
        companies: "شركات", persons: "أفراد", city: "المدينة",
        pin: "تثبيت في حسابي (يُطبَّق تلقائياً عند فتح الشاشة)", unpin: "إلغاء التثبيت",
        myQuotes: "عروض أسعاري", quotes: "عروض الأسعار", orders: "أوامر البيع",
        today: "اليوم", thisWeek: "الأسبوع", thisMonth: "الشهر", thisYear: "السنة",
        mineVoucher: "سنداتي", vPosted: "مُرحّل", vPaid: "مدفوع", partner: "العميل/المورد", journal: "دفتر اليومية",
    },
    en: {
        filterBy: "Filter by", groupBy: "Group by", clear: "Clear all",
        mine: "My invoices", draft: "Draft", posted: "Posted", notPaid: "Not paid", paid: "Paid",
        zatcaNot: "Not sent to ZATCA", zatcaSent: "Sent to ZATCA",
        zatcaUnknown: "Set the ZATCA status field in the company settings",
        salesperson: "Salesperson", customer: "Customer", vendor: "Vendor", buyer: "User", status: "Status",
        einvoice: "E-invoicing status",
        sections: { period: "Period", mine: "User", state: "Invoice status", payment: "Payment", zatca: "ZATCA", vstate: "Voucher status", qtype: "Document type", ptype: "Type", ptype2: "Document type", billing: "Bills" },
        myOrders: "My orders", toInvoice: "To invoice", myPurchases: "My purchases", rfqNew: "New RFQs",
        rfqSent: "Sent RFQs", pOrders: "Purchase orders", waitingBills: "Waiting bills", billsReceived: "Bills received",
        companies: "Companies", persons: "Individuals", city: "City",
        pin: "Pin to my account (applied automatically when the screen opens)", unpin: "Unpin",
        myQuotes: "My quotations", quotes: "Quotations", orders: "Sales orders",
        today: "Today", thisWeek: "Week", thisMonth: "Month", thisYear: "Year",
        mineVoucher: "My vouchers", vPosted: "Posted", vPaid: "Paid", partner: "Customer/Vendor", journal: "Journal",
    },
};

// Colour dot of each filter (the menu reads like a legend)
const DOTS = {
    mine: "#1971C2", draft: "#ADB5BD", posted: "#2B8A3E", notPaid: "#E03131", paid: "#1971C2",
    zatcaNot: "#F08C00", zatcaSent: "#0CA678", mineVoucher: "#1971C2", vPosted: "#2B8A3E", vPaid: "#1971C2",
    myQuotes: "#1971C2", quotes: "#E8590C", orders: "#2B8A3E", companies: "#364FC7", persons: "#1971C2",
    myOrders: "#1971C2", toInvoice: "#E8590C", myPurchases: "#1971C2", rfqNew: "#ADB5BD", rfqSent: "#F08C00",
    pOrders: "#2B8A3E", waitingBills: "#E03131", billsReceived: "#1971C2",
    today: "#F59F00", thisWeek: "#F76707", thisMonth: "#E8590C", thisYear: "#C92A2A",
};
// Material Symbols of the group-bys
const GROUP_ICONS = {
    invoice_user_id: "account_circle", user_id: "account_circle", partner_id: "contact_page", state: "flag",
    journal_id: "book", city: "location_on",
};

/** Domain "field within the current day / month / year" (user's time zone; datetime fields compared in UTC) */
function periodDomain(field, unit, isDatetime) {
    const now = luxon.DateTime.local();
    // weeks start on Sunday (Saudi / Egyptian work week), like the Skye calendar
    const start = unit === "week" ? now.startOf("day").minus({ days: now.weekday % 7 }) : now.startOf(unit);
    const end = start.plus({ [`${unit}s`]: 1 });
    const fmt = (d) => (isDatetime ? serializeDateTime(d) : serializeDate(d));
    return `[("${field}", ">=", "${fmt(start)}"), ("${field}", "<", "${fmt(end)}")]`;
}

// The filter items of each search model (kept across re-renders of the control panel)
const REGISTRY = new WeakMap();

/** Kind of documents list of the screen ("invoice", "payment", "quote", "partner"), false for the other screens */
function documentScreen(env) {
    const sm = env.searchModel;
    if (!sm || !sm.globalContext || !["list", "kanban"].includes(env.config.viewType)) {
        return false;
    }
    if (sm.resModel === "account.move") {
        return ["out_invoice", "out_refund", "in_invoice", "in_refund"].includes(sm.globalContext.default_move_type)
            ? "invoice"
            : false;
    }
    if (sm.resModel === "account.payment") {
        return ["inbound", "outbound"].includes(sm.globalContext.default_payment_type) ? "payment" : false;
    }
    if (sm.resModel === "sale.order") {
        return Object.values(sm.searchItems).some((i) => i.type === "filter" && i.name === "my_quotation")
            ? "quote"
            : "order";
    }
    if (sm.resModel === "purchase.order") {
        return "purchase";
    }
    if (sm.resModel === "res.partner") {
        return ["customer", "supplier"].includes(sm.globalContext.res_partner_search_mode) ? "partner" : false;
    }
    return false;
}

export class Odo20ListFilters extends Component {
    static template = "20_133_list_filters.ListFilters";
    static components = { Dropdown, DropdownItem };

    setup() {
        this.orm = useService("orm");
        this.sm = this.env.searchModel;
        this.kind = documentScreen(this.env);
        // purchase invoices / purchase returns: nothing about ZATCA
        this.isPurchase = ["in_invoice", "in_refund"].includes(this.sm.globalContext.default_move_type);
        this.isArabic = (user.lang || "").startsWith("ar");
        this.tx = TEXTS[this.isArabic ? "ar" : "en"];
        this.state = proxy({ zatca: null, zatcaHint: false, tick: 0, pins: { filters: [], groups: [] } });
        this.pinRecId = null;
        onWillStart(async () => {
            if (this.kind === "invoice" && !this.isPurchase) {
                await this.loadZatcaRule();
            }
            this.ensureItems();
            await this.loadPins();
        });
        // pinned items are applied once the screen is shown
        onMounted(() => this.applyPins());
        // every search change (also from the facets of the search bar): refresh the menus
        useBus(this.sm, "update", () => this.state.tick++);
    }

    // ZATCA status: field set on the company (Skye home dashboard settings) or Odoo's Saudi e-invoicing (edi_state)
    async loadZatcaRule() {
        try {
            const fields = await this.orm.call("account.move", "fields_get", [], { attributes: ["type", "store"] });
            let name = false;
            let values = [];
            let companyField = false;
            try {
                const [c] = await this.orm.read("res.company", [user.activeCompany.id], [
                    "x_odo20_zatca_field",
                    "x_odo20_zatca_sent_values",
                ]);
                companyField = true;
                name = (c.x_odo20_zatca_field || "").trim();
                values = (c.x_odo20_zatca_sent_values || "").split(",").map((v) => v.trim()).filter(Boolean);
            } catch {
                name = false; // the company setting does not exist (module not installed)
            }
            if (name && fields[name]) {
                if (fields[name].type === "boolean") {
                    this.state.zatca = { field: name, sent: `[("${name}", "=", True)]`, notSent: `[("${name}", "=", False)]`, groupable: fields[name].store };
                    return;
                }
                const vals = JSON.stringify(values.length ? values : ["sent"]);
                this.state.zatca = { field: name, sent: `[("${name}", "in", ${vals})]`, notSent: `[("${name}", "not in", ${vals})]`, groupable: fields[name].store };
                return;
            }
            if (fields.edi_state && fields.l10n_sa_chain_index) {
                this.state.zatca = { field: "edi_state", sent: `[("edi_state", "=", "sent")]`, notSent: `[("edi_state", "!=", "sent")]`, groupable: true };
                return;
            }
            // the setting exists but no field is chosen: say where to choose it
            this.state.zatcaHint = companyField;
        } catch {
            // ignore
        }
    }

    // Our items are added to the search model once (hidden from Odoo's own filter menu); for receipts, quotations
    // and customers / vendors the screen's own Odoo filters are used (so its default filter shows as active)
    ensureItems() {
        if (REGISTRY.has(this.sm)) {
            return;
        }
        const sm = this.sm;
        const t = this.tx;
        const reg = { filters: {}, sections: [] };
        const addOwn = (section, items) => {
            const groupId = sm.nextGroupId++;
            const groupNumber = sm.nextGroupNumber++;
            reg.sections.push({ key: section, items: items.map(([k]) => k) });
            for (const [key, domain] of items) {
                const id = sm.nextId++;
                sm.searchItems[id] = { id, type: "filter", description: t[key], domain, groupId, groupNumber, invisible: "True" };
                reg.filters[key] = id;
            }
        };
        const byName = (name) => Object.values(sm.searchItems).find((i) => i.type === "filter" && i.name === name);
        const addNative = (section, items) => {
            const keys = [];
            for (const [key, name] of items) {
                const item = byName(name);
                if (item) {
                    reg.filters[key] = item.id;
                    keys.push(key);
                }
            }
            if (keys.length) {
                reg.sections.push({ key: section, items: keys });
            }
        };
        // Period (today / week / month / year) on the date of the document, first section of every documents list
        const periodField = { invoice: ["invoice_date", false], payment: ["date", false], quote: ["date_order", true], order: ["date_order", true], purchase: ["date_order", true] }[this.kind];
        if (periodField) {
            const [f, dt] = periodField;
            addOwn("period", [
                ["today", periodDomain(f, "day", dt)],
                ["thisWeek", periodDomain(f, "week", dt)],
                ["thisMonth", periodDomain(f, "month", dt)],
                ["thisYear", periodDomain(f, "year", dt)],
            ]);
        }
        if (this.kind === "invoice") {
            addOwn("mine", [["mine", `[("invoice_user_id", "=", uid)]`]]);
            addOwn("state", [["draft", `[("state", "=", "draft")]`], ["posted", `[("state", "=", "posted")]`]]);
            addOwn("payment", [
                ["notPaid", `[("payment_state", "in", ["not_paid", "partial"])]`],
                ["paid", `[("payment_state", "in", ["paid", "in_payment"])]`],
            ]);
            const z = this.state.zatca;
            if (z) {
                addOwn("zatca", [["zatcaNot", z.notSent], ["zatcaSent", z.sent]]);
            }
        } else if (this.kind === "payment") {
            addOwn("mine", [["mineVoucher", `[("create_uid", "=", uid)]`]]);
            addNative("vstate", [["draft", "state_draft"], ["vPosted", "state_posted"], ["vPaid", "state_paid"]]);
        } else if (this.kind === "quote") {
            addNative("mine", [["myQuotes", "my_quotation"]]);
            addNative("qtype", [["quotes", "draft"], ["orders", "sales"]]);
        } else if (this.kind === "order") {
            addNative("mine", [["myOrders", "my_sale_orders_filter"]]);
            addNative("qtype", [["toInvoice", "to_invoice"]]);
        } else if (this.kind === "purchase") {
            addNative("mine", [["myPurchases", "my_purchases"]]);
            addNative("ptype2", [["rfqNew", "draft_rfqs"], ["rfqSent", "waiting_rfqs"], ["pOrders", "approved"]]);
            addNative("billing", [["waitingBills", "not_invoiced"], ["billsReceived", "invoiced"]]);
        } else if (this.kind === "partner") {
            // Odoo 20 has no Companies / Individuals filters on contacts: our own
            addOwn("ptype", [["companies", `[("is_company", "=", True)]`], ["persons", `[("is_company", "=", False)]`]]);
        }
        REGISTRY.set(sm, reg);
    }

    get reg() {
        return REGISTRY.get(this.sm);
    }
    isActive(id) {
        this.state.tick; // re-render dependency
        return !!id && this.sm.query.some((q) => q.searchItemId === id);
    }

    // ---------------------------------------------------------------- filters
    get filterSections() {
        const t = this.tx;
        const sections = this.reg.sections.map((s) => ({
            key: s.key,
            label: t.sections[s.key],
            items: s.items.map((k) => ({
                key: k, label: t[k], dot: DOTS[k], id: this.reg.filters[k],
                active: this.isActive(this.reg.filters[k]), pinned: this.isPinned("filters", k),
            })),
        }));
        if (this.state.zatcaHint) {
            sections.push({ key: "zatca", label: t.sections.zatca, hint: t.zatcaUnknown, items: [] });
        }
        return sections;
    }
    get activeFilterCount() {
        return Object.values(this.reg.filters).filter((id) => this.isActive(id)).length;
    }
    toggleFilter(id) {
        this.sm.toggleSearchItem(id);
        this.state.tick++;
    }
    itemClass(active) {
        return "o_odo20_inv_item" + (active ? " o_odo20_menu_item_active" : "");
    }
    btnClass(count) {
        return "o_odo20_inv_btn btn" + (count ? " o_odo20_on" : "");
    }

    // ---------------------------------------------------------------- pinned items (star)
    // Pinned filters / group-bys of the user for this screen, kept in one ir.filters record of the user
    // (name "odo20_pins", context {"odo20_pins": {"filters": [...], "groups": [...]}}), applied when the screen opens.
    pinDomain() {
        return [
            ["name", "=", "odo20_pins"],
            ["model_id", "=", this.sm.resModel],
            ["user_ids", "in", [user.userId]],
            ["action_id", "=", this.env.config.actionId || false],
        ];
    }
    async loadPins() {
        try {
            const recs = await this.orm.searchRead("ir.filters", this.pinDomain(), ["context"], { limit: 1 });
            if (recs.length) {
                this.pinRecId = recs[0].id;
                const ctx = JSON.parse(recs[0].context || "{}");
                const pins = ctx.odo20_pins || {};
                this.state.pins = { filters: pins.filters || [], groups: pins.groups || [] };
            }
        } catch {
            // no pins
        }
    }
    applyPins() {
        const reg = this.reg;
        if (reg.pinsApplied) {
            return; // once per screen opening
        }
        reg.pinsApplied = true;
        for (const key of this.state.pins.filters) {
            const id = reg.filters[key];
            if (id && !this.isActive(id)) {
                this.sm.toggleSearchItem(id);
            }
        }
        const fields = new Set(this.groupByOptions.map((o) => o.field));
        for (const field of this.state.pins.groups) {
            if (fields.has(field) && !this.groupByActive(field)) {
                this.toggleGroupBy(field);
            }
        }
        this.state.tick++;
    }
    isPinned(kind, key) {
        return this.state.pins[kind].includes(key);
    }
    async togglePin(kind, key) {
        const list = this.state.pins[kind];
        const pinned = list.includes(key);
        this.state.pins[kind] = pinned ? list.filter((k) => k !== key) : [...list, key];
        // pinning also applies the item now
        if (!pinned) {
            if (kind === "filters") {
                const id = this.reg.filters[key];
                if (id && !this.isActive(id)) {
                    this.toggleFilter(id);
                }
            } else if (!this.groupByActive(key)) {
                this.toggleGroupBy(key);
            }
        }
        const context = JSON.stringify({ odo20_pins: { filters: this.state.pins.filters, groups: this.state.pins.groups } });
        try {
            if (this.pinRecId) {
                await this.orm.write("ir.filters", [this.pinRecId], { context });
            } else {
                const [id] = await this.orm.create("ir.filters", [{
                    name: "odo20_pins",
                    model_id: this.sm.resModel,
                    user_ids: [[6, 0, [user.userId]]],
                    action_id: this.env.config.actionId || false,
                    domain: "[]",
                    context,
                    is_default: false,
                }]);
                this.pinRecId = id;
            }
        } catch {
            // ignore (the pin stays for this session)
        }
    }

    // ---------------------------------------------------------------- group by
    get groupByOptions() {
        const t = this.tx;
        let out;
        if (this.kind === "partner") {
            out = [{ field: "user_id", label: t.salesperson }, { field: "city", label: t.city }];
        } else if (this.kind === "quote") {
            out = [{ field: "user_id", label: t.salesperson }, { field: "partner_id", label: t.customer }];
        } else if (this.kind === "order" || this.kind === "purchase") {
            const isPur = this.kind === "purchase";
            out = [
                { field: "user_id", label: isPur ? t.buyer : t.salesperson },
                { field: "partner_id", label: isPur ? t.vendor : t.customer },
                { field: "state", label: t.status },
            ];
        } else if (this.kind === "payment") {
            out = [
                { field: "partner_id", label: t.partner },
                { field: "journal_id", label: t.journal },
                { field: "state", label: t.status },
            ];
        } else {
            out = [
                { field: "invoice_user_id", label: this.isPurchase ? t.buyer : t.salesperson },
                { field: "partner_id", label: this.isPurchase ? t.vendor : t.customer },
                { field: "state", label: t.status },
            ];
            if (this.state.zatca && this.state.zatca.groupable) {
                out.push({ field: this.state.zatca.field, label: t.einvoice, icon: "qr_code" });
            }
        }
        return out
            .filter((o) => this.sm.searchViewFields[o.field])
            .map((o) => ({
                ...o,
                icon: o.icon || GROUP_ICONS[o.field] || "flag",
                active: this.groupByActive(o.field),
                pinned: this.isPinned("groups", o.field),
            }));
    }
    groupByItem(field) {
        return Object.values(this.sm.searchItems).find((i) => i.type === "groupBy" && i.fieldName === field);
    }
    groupByActive(field) {
        this.state.tick;
        const item = this.groupByItem(field);
        return !!item && this.sm.query.some((q) => q.searchItemId === item.id);
    }
    get activeGroupCount() {
        return this.groupByOptions.filter((o) => o.active).length;
    }
    toggleGroupBy(field) {
        const item = this.groupByItem(field);
        if (item) {
            this.sm.toggleSearchItem(item.id);
        } else {
            this.sm.createNewGroupBy(field);
        }
        this.state.tick++;
    }

    clearAll() {
        const ids = new Set(Object.values(this.reg.filters));
        for (const o of this.groupByOptions) {
            const item = this.groupByItem(o.field);
            if (item) {
                ids.add(item.id);
            }
        }
        // the query of Odoo 20 is a proxy array: remove in place
        for (let i = this.sm.query.length - 1; i >= 0; i--) {
            if (ids.has(this.sm.query[i].searchItemId)) {
                this.sm.query.splice(i, 1);
            }
        }
        this.sm._notify();
        this.state.tick++;
    }
}

ControlPanel.components = { ...ControlPanel.components, Odo20ListFilters };
patch(ControlPanel.prototype, {
    get odo20ListFilters() {
        return !!documentScreen(this.env);
    },
});
