/*
 * Skye list dates (20_130_list_dates): "from date → to date" in the control panel of the documents lists (sales /
 * purchase invoices and returns, receipts / payment vouchers, quotations, purchases), list and kanban.
 * - One filter on the date of the document (invoice_date / date / date_order), updated in place, shown as a facet.
 * - No date chosen: the two dates show the real first and last dates of the current results (refreshed on every
 *   search).
 * - A click on a date opens our own calendar under it ("From date" / "To date"); no typing.
 * Texts follow the user's language. Owl 3 (Odoo 20).
 */
import { Component, onWillStart, proxy, signal, useListener } from "@odoo/owl";
import { user } from "@web/core/user";
import { useBus, useService } from "@web/core/utils/hooks";
import { patch } from "@web/core/utils/patch";
import { ControlPanel } from "@web/search/control_panel/control_panel";

// Texts by the user's language (Odoo 20 does not send the JS translations of imported modules to the browser)
const TEXTS = {
    ar: {
        from: "من تاريخ", to: "إلى تاريخ", clearDates: "مسح التاريخ", today: "اليوم",
        weekdays: ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"],
        invoiceDate: "تاريخ الفاتورة", voucherDate: "تاريخ السند", orderDate: "تاريخ الطلب",
    },
    en: {
        from: "From", to: "To", clearDates: "Clear dates", today: "Today",
        weekdays: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
        invoiceDate: "Invoice date", voucherDate: "Voucher date", orderDate: "Order date",
    },
};

// The date item of each search model (kept across re-renders of the control panel)
const REGISTRY = new WeakMap();

/** Screens with the dates, and their date field: false for the other screens */
export function odo20DocumentScreen(env) {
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
        // the quotations screens (their search view has the "My Quotations" filter)
        return Object.values(sm.searchItems).some((i) => i.type === "filter" && i.name === "my_quotation")
            ? "quote"
            : false;
    }
    if (sm.resModel === "purchase.order") {
        // purchases (requests for quotation and purchase orders): date_order, a date-time like the quotations
        return "quote";
    }
    if (sm.resModel === "res.partner") {
        return ["customer", "supplier"].includes(sm.globalContext.res_partner_search_mode) ? "partner" : false;
    }
    return false;
}

export class Odo20ListDates extends Component {
    static template = "20_130_list_dates.ListDates";

    setup() {
        this.orm = useService("orm");
        this.sm = this.env.searchModel;
        this.kind = odo20DocumentScreen(this.env);
        this.dateField = { invoice: "invoice_date", payment: "date", quote: "date_order" }[this.kind];
        this.isArabic = (user.lang || "").startsWith("ar");
        this.tx = TEXTS[this.isArabic ? "ar" : "en"];
        this.state = proxy({ from: "", to: "", autoFrom: "", autoTo: "", cal: null });
        this.datesRef = signal.ref();
        // by default every document screen shows the same period for every user: from the start of the year to
        // today (Wael 2026-12-04); the user can change or clear the dates
        const isNew = !REGISTRY.has(this.sm);
        if (isNew) {
            REGISTRY.set(this.sm, { id: null, from: "", to: "" });
        }
        const reg = REGISTRY.get(this.sm);
        this.state.from = reg.from;
        this.state.to = reg.to;
        if (isNew && this.dateField) {
            const today = luxon.DateTime.local();
            this.state.from = today.startOf("year").toISODate();
            this.state.to = today.toISODate();
            this.applyDates();
        }
        // click outside the dates / calendar: close the calendar
        useListener(window, "mousedown", (ev) => {
            const el = this.datesRef();
            if (this.state.cal && el && !el.contains(ev.target)) {
                this.state.cal = null;
            }
        });
        onWillStart(() => this.refreshAutoDates());
        // every search change: refresh the real dates of the results
        useBus(this.sm, "update", () => this.refreshAutoDates());
    }

    // First and last dates of the current results
    async refreshAutoDates() {
        try {
            const f = this.dateField;
            const [row] = await this.orm.formattedReadGroup(this.sm.resModel, this.sm.domain, [], [`${f}:min`, `${f}:max`]);
            this.state.autoFrom = this.toIso(row && row[`${f}:min`]);
            this.state.autoTo = this.toIso(row && row[`${f}:max`]);
        } catch {
            this.state.autoFrom = "";
            this.state.autoTo = "";
        }
    }
    get shownFrom() {
        return this.state.from || this.state.autoFrom;
    }
    get shownTo() {
        return this.state.to || this.state.autoTo;
    }
    // ISO date (YYYY-MM-DD) of a date or date-time value of the server (date-times are UTC: local day)
    toIso(value) {
        if (!value || typeof value !== "string") {
            return "";
        }
        if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(value)) {
            const dt = luxon.DateTime.fromFormat(value.slice(0, 19), "yyyy-MM-dd HH:mm:ss", { zone: "utc" });
            return dt.isValid ? dt.toLocal().toISODate() : value.slice(0, 10);
        }
        return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : "";
    }
    fmt(iso) {
        return iso ? iso.split("-").reverse().join("/") : "— / — / —";
    }
    dayClass(which) {
        const set = which === "from" ? this.state.from : this.state.to;
        return (
            "o_odo20_inv_day" +
            (set ? " o_odo20_set" : "") +
            (this.state.cal && this.state.cal.which === which ? " o_odo20_open" : "")
        );
    }

    // ------------------------------------------------ calendar (opened by a click on a date)
    openPicker(which) {
        if (this.state.cal && this.state.cal.which === which) {
            this.state.cal = null;
            return;
        }
        const shown = which === "from" ? this.shownFrom : this.shownTo;
        const base = shown ? luxon.DateTime.fromISO(shown) : luxon.DateTime.local();
        this.state.cal = { which, month: base.startOf("month").toISODate() };
    }
    moveMonth(step) {
        this.state.cal.month = luxon.DateTime.fromISO(this.state.cal.month).plus({ months: step }).toISODate();
    }
    get calendar() {
        const cal = this.state.cal;
        const month = luxon.DateTime.fromISO(cal.month);
        const loc = this.isArabic ? "ar-u-nu-latn" : "en";
        const selected = cal.which === "from" ? this.state.from : this.state.to;
        const today = luxon.DateTime.local().toISODate();
        const lo = this.state.from || "";
        const hi = this.state.to || "";
        // weeks start on Sunday
        let d = month.minus({ days: month.weekday % 7 });
        const weeks = [];
        for (let w = 0; w < 6; w++) {
            const days = [];
            for (let i = 0; i < 7; i++) {
                const iso = d.toISODate();
                const cls =
                    "o_odo20_cal_day" +
                    (d.month !== month.month ? " o_out" : "") +
                    (iso === today ? " o_today" : "") +
                    (iso === selected ? " o_sel" : "") +
                    (lo && hi && iso > lo && iso < hi ? " o_range" : "") +
                    (iso === lo || iso === hi ? " o_edge" : "");
                days.push({ iso, day: d.day, cls });
                d = d.plus({ days: 1 });
            }
            weeks.push({ key: `w${w}`, days });
        }
        return {
            title: cal.which === "from" ? this.tx.from : this.tx.to,
            icon: cal.which === "from" ? "calendar_add_on" : "event_available",
            monthLabel: month.setLocale(loc).toFormat("LLLL yyyy"),
            weekdays: this.tx.weekdays,
            weeks,
        };
    }
    pickDay(iso) {
        this.state[this.state.cal.which] = iso;
        // keep from <= to
        if (this.state.from && this.state.to && this.state.from > this.state.to) {
            [this.state.from, this.state.to] = [this.state.to, this.state.from];
        }
        this.state.cal = null;
        this.applyDates();
    }
    pickToday() {
        this.pickDay(luxon.DateTime.local().toISODate());
    }
    clearOne() {
        this.state[this.state.cal.which] = "";
        this.state.cal = null;
        this.applyDates();
    }
    clearDates() {
        this.state.from = "";
        this.state.to = "";
        this.applyDates();
    }
    applyDates(notify = true) {
        const sm = this.sm;
        const reg = REGISTRY.get(sm);
        const { from, to } = this.state;
        reg.from = from;
        reg.to = to;
        if (reg.id === null) {
            const id = sm.nextId++;
            sm.searchItems[id] = {
                id, type: "filter", description: "", domain: "[]",
                groupId: sm.nextGroupId++, groupNumber: sm.nextGroupNumber++, invisible: "True",
            };
            reg.id = id;
        }
        const item = sm.searchItems[reg.id];
        const domain = [];
        // date_order (quotations) is a date-time: whole local days, sent in UTC
        const bound = (iso, end) => {
            if (this.kind !== "quote") {
                return iso;
            }
            const d = luxon.DateTime.fromISO(iso);
            return (end ? d.endOf("day") : d.startOf("day")).toUTC().toFormat("yyyy-MM-dd HH:mm:ss");
        };
        if (from) {
            domain.push(`("${this.dateField}", ">=", "${bound(from, false)}")`);
        }
        if (to) {
            domain.push(`("${this.dateField}", "<=", "${bound(to, true)}")`);
        }
        // documents without a date yet (draft invoices) are always shown
        item.domain = domain.length
            ? `["|", ("${this.dateField}", "=", False), ${domain.length > 1 ? '"&", ' : ""}${domain.join(", ")}]`
            : "[]";
        const fmt = (d) => (d ? d.split("-").reverse().join("/") : "…");
        const label = { invoice: this.tx.invoiceDate, payment: this.tx.voucherDate, quote: this.tx.orderDate }[this.kind];
        item.description = `${label}: ${fmt(from)} → ${fmt(to)}`;
        const index = sm.query.findIndex((q) => q.searchItemId === item.id);
        if (domain.length && index < 0) {
            sm.query.push({ searchItemId: item.id });
        } else if (!domain.length && index >= 0) {
            sm.query.splice(index, 1);
        }
        if (notify) {
            sm._notify();
        }
    }
}

ControlPanel.components = { ...ControlPanel.components, Odo20ListDates };
patch(ControlPanel.prototype, {
    get odo20ListDates() {
        const kind = odo20DocumentScreen(this.env);
        return !!kind && kind !== "partner";
    },
});
