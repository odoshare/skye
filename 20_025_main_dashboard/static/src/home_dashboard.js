/** @odoo-module **/
/*
 * Home dashboard (client action "20_025_main_dashboard").
 *  1. Hero: greeting, date, period selector and 4 headline figures (net sales, net purchases,
 *     due from customers, due to vendors).
 *  2. Chart "Sales and purchases" (SVG bars by day / month / year) + rings "Collection and payment".
 *  3. Sales pipeline: open quotations -> sales orders -> waiting for invoicing -> fully invoiced.
 *  4. Cards: sales returns, purchase returns, point of sale.
 * Every block reads with the user's own rights: a block whose model is missing (app not installed)
 * or not readable is not shown. Every figure opens the matching list. Texts: TEXTS.ar / TEXTS.en.
 * Also registers the fixed "Home" tile of the odo20 backend theme (registry "odo20_theme_extra_tiles").
 *
 * Odoo 20 port: state = proxy (no useState), props = useProps(standardActionServiceProps), user / current company from
 * @web/core/user (no "user" / "company" services), formatted_read_group (no read_group), list_view_ref (no
 * tree_view_ref), no t-model on plain state (inputs use t-on-change), Material Symbols for the "fa-*" icons (scss),
 * ZATCA: Odoo 20 Saudi e-invoicing = l10n_sa_edi_state (accepted / warning).
 */
import { Component, onWillStart, proxy, useProps } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { user } from "@web/core/user";
import { standardActionServiceProps } from "@web/webclient/actions/action_plugin";
import { browser } from "@web/core/browser/browser";
import { serializeDate, serializeDateTime } from "@web/core/l10n/dates";
import { formatMonetary } from "@web/views/fields/formatters";

const { DateTime } = luxon;

const TEXTS = {
    ar: {
        hello: "مرحباً،",
        subtitle: "سعداء بكونك عميلاً لدى سكاي",
        periods: { today: "اليوم", month: "هذا الشهر", year: "هذه السنة", custom: "مخصص" },
        from: "من",
        to: "إلى",
        apply: "تطبيق",
        cancel: "إلغاء",
        badRange: "تاريخ البداية بعد تاريخ النهاية",
        docs: (n) => (n === 0 ? "لا توجد مستندات" : n === 1 ? "مستند واحد" : n === 2 ? "مستندان" : n >= 3 && n <= 10 ? `${n} مستندات` : `${n} مستند`),
        orders: (n) => (n === 0 ? "لا توجد طلبات" : n === 1 ? "طلب واحد" : n === 2 ? "طلبان" : n >= 3 && n <= 10 ? `${n} طلبات` : `${n} طلب`),
        hSales: "المبيعات",
        hSalesReturns: "مرتجعات المبيعات",
        hNetSales: "صافي المبيعات",
        hNetSalesHint: "المبيعات بعد خصم المرتجعات",
        hPurchases: "المشتريات",
        hPurchaseReturns: "مرتجعات المشتريات",
        hNetPurchases: "صافي المشتريات",
        hNetPurchasesHint: "المشتريات بعد خصم المرتجعات",
        vatTitle: "الضريبة",
        vatSub: "ضريبة القيمة المضافة لسنة {year} من الفواتير المعتمدة، لكل ربع",
        quarters: ["الربع الأول", "الربع الثاني", "الربع الثالث", "الربع الرابع"],
        months: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
        currentQuarter: "الربع الحالي",
        hVat: "صافي الضريبة",
        hVatHint: "بعد خصم ضريبة المرتجعات",
        hVatDue: "مستحقة للهيئة",
        hVatCredit: "رصيد لصالحك",
        netSalesRow: "صافي المبيعات",
        netReturnsRow: "صافي المرتجعات",
        netPurchasesRow: "صافي المشتريات",
        untaxedRow: "قبل الضريبة",
        tax: "الضريبة",
        totalSales: "إجمالي المبيعات",
        totalReturns: "إجمالي المرتجعات",
        totalPurchases: "إجمالي المشتريات",
        salesTax: "ضريبة المبيعات",
        purchasesTax: "ضريبة المشتريات",
        chartTitle: "المبيعات والمشتريات",
        chartSub: { today: "آخر 7 أيام", month: "أيام هذا الشهر", year: "أشهر هذه السنة", custom: "الفترة المخصصة" },
        sales: "المبيعات",
        purchases: "المشتريات",
        noChart: "لا توجد حركة في هذه الفترة",
        ringsTitle: "التحصيل والسداد",
        customers: "العملاء",
        vendors: "الموردون",
        collected: "المحصّل",
        paid: "المسدد",
        notDue: "غير مستحق بعد",
        overdue: "متأخر السداد",
        pipelineTitle: "خطوات البيع والفوترة",
        pipelineSub: "من عرض السعر حتى التحصيل",
        stepQuotations: "عروض الأسعار",
        stepOrders: "أوامر البيع",
        stepDeliveries: "الشحن والتوصيل",
        stepDraftInvoices: "فواتير مسودة",
        stepPostedInvoices: "فواتير معتمدة",
        stepUnpaidInvoices: "فواتير غير مسددة",
        stepReturnedInvoices: "فواتير مرتجعة",
        stepPaidInvoices: "فواتير مسددة",
        invoices: (n) => (n === 0 ? "لا توجد فواتير" : n === 1 ? "فاتورة واحدة" : n === 2 ? "فاتورتان" : n >= 3 && n <= 10 ? `${n} فواتير` : `${n} فاتورة`),
        zPosted: "الفواتير المعتمدة",
        zSent: "المرسلة للزكاة",
        zNotSent: "لم تُرسل للزكاة",
        zCustomerInvoices: "فواتير المبيعات",
        zCreditNotes: "إشعارات الدائن",
        zAmount: "القيمة",
        zTax: "الضريبة",
        zShare: "نسبة الإرسال",
        zOldest: "أقدم فاتورة",
        zAllSent: "كل الفواتير مرسلة",
        zUnknown: "لم يتم التعرف على وحدة الربط مع الزكاة.",
        zUnknownAdmin: "حدّد حقل الحالة من: الإعدادات ← الشركات ← تبويب «الزكاة (الصفحة الرئيسية)».",
        empty: "لا توجد بيانات يمكنك الاطلاع عليها بعد.",
        refresh: "تحديث",
        open: "فتح",
    },
    en: {
        hello: "Hello,",
        subtitle: "We are glad to have you as a Skye customer",
        periods: { today: "Today", month: "This month", year: "This year", custom: "Custom" },
        from: "From",
        to: "To",
        apply: "Apply",
        cancel: "Cancel",
        badRange: "The start date is after the end date",
        docs: (n) => (n === 0 ? "No documents" : `${n} document${n === 1 ? "" : "s"}`),
        orders: (n) => (n === 0 ? "No orders" : `${n} order${n === 1 ? "" : "s"}`),
        hSales: "Sales",
        hSalesReturns: "Sales returns",
        hNetSales: "Net sales",
        hNetSalesHint: "Sales minus returns",
        hPurchases: "Purchases",
        hPurchaseReturns: "Purchase returns",
        hNetPurchases: "Net purchases",
        hNetPurchasesHint: "Purchases minus returns",
        vatTitle: "VAT",
        vatSub: "Value added tax of {year} from the posted invoices, by quarter",
        quarters: ["First quarter", "Second quarter", "Third quarter", "Fourth quarter"],
        months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
        currentQuarter: "Current quarter",
        hVat: "Net VAT",
        hVatHint: "Returns VAT deducted",
        hVatDue: "Payable to the authority",
        hVatCredit: "Credit in your favour",
        netSalesRow: "Net sales",
        netReturnsRow: "Net returns",
        netPurchasesRow: "Net purchases",
        untaxedRow: "Before VAT",
        tax: "VAT",
        totalSales: "Total sales",
        totalReturns: "Total returns",
        totalPurchases: "Total purchases",
        salesTax: "Sales VAT",
        purchasesTax: "Purchase VAT",
        chartTitle: "Sales and purchases",
        chartSub: { today: "Last 7 days", month: "Days of this month", year: "Months of this year", custom: "Custom period" },
        sales: "Sales",
        purchases: "Purchases",
        noChart: "No activity in this period",
        ringsTitle: "Collection and payment",
        customers: "Customers",
        vendors: "Vendors",
        collected: "Collected",
        paid: "Paid",
        notDue: "Not due yet",
        overdue: "Overdue",
        pipelineTitle: "Sales and invoicing steps",
        pipelineSub: "From quotation to payment",
        stepQuotations: "Quotations",
        stepOrders: "Sales orders",
        stepDeliveries: "Shipping and delivery",
        stepDraftInvoices: "Draft invoices",
        stepPostedInvoices: "Posted invoices",
        stepUnpaidInvoices: "Unpaid invoices",
        stepReturnedInvoices: "Returned invoices",
        stepPaidInvoices: "Paid invoices",
        invoices: (n) => (n === 0 ? "No invoices" : `${n} invoice${n === 1 ? "" : "s"}`),
        zPosted: "Posted invoices",
        zSent: "Sent to ZATCA",
        zNotSent: "Not sent to ZATCA",
        zCustomerInvoices: "Customer invoices",
        zCreditNotes: "Credit notes",
        zAmount: "Amount",
        zTax: "VAT",
        zShare: "Sent share",
        zOldest: "Oldest invoice",
        zAllSent: "All invoices are sent",
        zUnknown: "The ZATCA integration module was not recognised.",
        zUnknownAdmin: "Set the status field in: Settings > Companies > tab “ZATCA (Home page)”.",
        empty: "There is no data you can see yet.",
        refresh: "Refresh",
        open: "Open",
    },
};

// Skye blue palette (Wael 2026-12-04): #233D78 #01509B #2267B2 #3280C2 #4A9CD4 #64B5E4; red is kept only for "overdue"
// sales = #2267B2, purchases = #64B5E4 (chart bars and rings); ZATCA cards in blue shades
const C = {
    brand: "#1864AB",
    sales: "#2267B2",
    purchases: "#64B5E4",
    quotations: "#339AF0",
    zPosted: "#01509B",
    zSent: "#2267B2",
    zNotSent: "#F08C00",
    zIdle: "#4A9CD4",
    overdue: "#E03131",
    notDue: "#64B5E4",
};

// List views opened from the dashboard
const TREE_VIEWS = {
    out_invoice: "account.view_out_invoice_tree",
    out_refund: "account.view_out_credit_note_tree",
    in_invoice: "account.view_in_invoice_bill_tree",
    in_refund: "account.view_in_invoice_refund_tree",
};

const PERIOD_KEY = "odo20_home_dashboard_period";
const CUSTOM_KEY = "odo20_home_dashboard_custom";
const CHART = { w: 860, h: 270, left: 56, right: 12, top: 16, bottom: 34 };

/*
 * Odoo 20 has no read_group: formatted_read_group returns the aggregates as "field:agg" and the date groups as
 * [first day, label]. Rows are converted to the Odoo 17 shape used below: field (aggregate), __count, and
 * __range[groupby].from for date groups.
 */
async function readGroup(orm, model, domain, fields, groupby) {
    const rows = await orm.formattedReadGroup(model, domain, groupby, [...fields, "__count"], {});
    return rows.map((row) => {
        const out = { __count: row.__count || 0, __range: {} };
        for (const f of fields) {
            out[f.split(":")[0]] = row[f] || 0;
        }
        for (const g of groupby) {
            const v = row[g];
            if (g.includes(":")) {
                out[g] = v ? v[1] : false;
                out.__range[g] = { from: v ? v[0] : false };
            } else {
                out[g] = v;
            }
        }
        return out;
    });
}

export class Odo20HomeDashboard extends Component {
    static template = "20_025_main_dashboard.Dashboard";
    props = useProps(standardActionServiceProps);

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.isArabic = (user.lang || "").startsWith("ar");
        this.tx = TEXTS[this.isArabic ? "ar" : "en"];
        this.C = C;
        // every user opens on the same figures: from the start of the year to today (Wael 2026-12-04); a period
        // chosen on the page is kept only while the page is open
        let period = "year";
        let custom = {};
        try {
            custom = JSON.parse(browser.localStorage.getItem(CUSTOM_KEY) || "{}");
        } catch {
            // storage unavailable
        }
        const today = DateTime.local();
        const customFrom = custom.from || today.startOf("month").toISODate();
        const customTo = custom.to || today.toISODate();

        this.state = proxy({
            heroColor: false, // company colour of the top section (false = default gradient)
            period,
            loading: true,
            currencyId: false,
            data: {},
            customFrom, // applied custom range (ISO dates)
            customTo,
            showCustom: false, // date picker open
            draftFrom: customFrom, // values being edited in the picker
            draftTo: customTo,
            customError: false,
        });
        onWillStart(async () => {
            try {
                const [company] = await this.orm.read("res.company", [user.activeCompany.id], ["currency_id"]);
                this.state.currencyId = company.currency_id && company.currency_id[0];
            } catch {
                this.state.currencyId = false;
            }
            try {
                const [company] = await this.orm.read("res.company", [user.activeCompany.id], ["x_odo20_home_color"]);
                const color = (company.x_odo20_home_color || "").trim();
                this.state.heroColor = /^#[0-9a-fA-F]{3,8}$/.test(color) ? color : false;
            } catch {
                this.state.heroColor = false;
            }
            await this.load();
        });
    }

    // ------------------------------------------------------------------ header
    get periods() {
        return ["today", "month", "year", "custom"].map((key) => ({
            key,
            label: key === "custom" && this.state.period === "custom" ? this.customLabel : this.tx.periods[key],
            icon: key === "custom" ? "fa-calendar" : false,
        }));
    }
    get customLabel() {
        const loc = this.isArabic ? "ar-u-nu-latn" : "en";
        const a = DateTime.fromISO(this.state.customFrom).setLocale(loc);
        const b = DateTime.fromISO(this.state.customTo).setLocale(loc);
        const sameYear = a.year === b.year;
        return `${a.toFormat(sameYear ? "d LLL" : "d LLL yyyy")} – ${b.toFormat("d LLL yyyy")}`;
    }
    get userName() {
        return user.name || "";
    }
    get todayLabel() {
        return DateTime.now().setLocale(this.isArabic ? "ar-u-nu-latn" : "en").toLocaleString(DateTime.DATE_HUGE);
    }
    // Colour chosen in Settings > General Settings > Home page (a gradient is derived from it)
    get heroStyle() {
        return this.state.heroColor ? `--odo20-hero: ${this.state.heroColor};` : "";
    }

    async setPeriod(key) {
        if (key === "custom") {
            // open (or close) the date picker; the range is applied with "Apply"
            this.state.draftFrom = this.state.customFrom;
            this.state.draftTo = this.state.customTo;
            this.state.customError = false;
            this.state.showCustom = !this.state.showCustom;
            return;
        }
        this.state.showCustom = false;
        if (key === this.state.period) {
            return;
        }
        this.state.period = key;
        try {
            browser.localStorage.setItem(PERIOD_KEY, key);
        } catch {
            // storage unavailable
        }
        await this.load();
    }

    async applyCustom() {
        const from = this.state.draftFrom;
        const to = this.state.draftTo;
        if (!from || !to || from > to) {
            this.state.customError = true;
            return;
        }
        Object.assign(this.state, { customFrom: from, customTo: to, period: "custom", showCustom: false, customError: false });
        try {
            browser.localStorage.setItem(PERIOD_KEY, "custom");
            browser.localStorage.setItem(CUSTOM_KEY, JSON.stringify({ from, to }));
        } catch {
            // storage unavailable
        }
        await this.load();
    }
    setDraft(key, ev) {
        this.state[key] = ev.target.value;
    }
    cancelCustom() {
        this.state.showCustom = false;
        this.state.customError = false;
    }

    // ------------------------------------------------------------------ helpers
    range() {
        const p = this.state.period;
        if (p === "custom") {
            return { start: DateTime.fromISO(this.state.customFrom).startOf("day"), end: DateTime.fromISO(this.state.customTo).endOf("day") };
        }
        const now = DateTime.local();
        const unit = p === "today" ? "day" : p;
        // up to today: the month and the year to date
        return { start: now.startOf(unit), end: now.endOf("day") };
    }
    dateDomain(field, r = this.range()) {
        return r ? [[field, ">=", serializeDate(r.start)], [field, "<=", serializeDate(r.end)]] : [];
    }
    datetimeDomain(field, r = this.range()) {
        return r ? [[field, ">=", serializeDateTime(r.start)], [field, "<=", serializeDateTime(r.end)]] : [];
    }
    async sum(model, domain, fields) {
        const res = await readGroup(this.orm, model, domain, fields.map((f) => `${f}:sum`), []);
        const row = res[0] || {};
        const out = { count: row.__count || 0 };
        for (const f of fields) {
            out[f] = row[f] || 0;
        }
        return out;
    }
    money(value) {
        return formatMonetary(Math.abs(value || 0), { currencyId: this.state.currencyId });
    }
    short(value) {
        const v = Math.abs(value || 0);
        if (v >= 1e6) {
            return `${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M`;
        }
        if (v >= 1e3) {
            return `${(v / 1e3).toFixed(v >= 1e4 ? 0 : 1)}K`;
        }
        return String(Math.round(v));
    }
    async safe(promise) {
        try {
            return await promise;
        } catch {
            return null; // app not installed or no access: the block is not shown
        }
    }

    // ------------------------------------------------------------------ data
    async load() {
        this.state.loading = true;
        const [sales, salesRet, purch, purchRet, pipeline, zatca, chart, vatQuarters] = await Promise.all([
            this.safe(this.moveStats("out_invoice")),
            this.safe(this.moveStats("out_refund")),
            this.safe(this.moveStats("in_invoice")),
            this.safe(this.moveStats("in_refund")),
            this.safe(this.pipeline()),
            this.safe(this.zatcaStats()),
            this.safe(this.chartData()),
            this.safe(this.vatByQuarter()),
        ]);
        this.state.data = { sales, salesRet, purch, purchRet, pipeline, zatca, chart, vatQuarters };
        this.state.loading = false;
    }

    /*
     * VAT of the current calendar year, quarter by quarter (Wael 2026-12-04), whatever the period chosen above:
     * posted invoices and credit notes by invoice date; sales VAT - sales returns VAT, purchases VAT - purchase returns
     * VAT, net = sales - purchases (a negative net is a credit). A new year starts again from the first quarter.
     */
    async vatByQuarter() {
        const now = DateTime.local();
        const year = now.year;
        const types = ["out_invoice", "out_refund", "in_invoice", "in_refund"];
        const yStart = DateTime.local(year, 1, 1).startOf("day");
        const yEnd = DateTime.local(year, 12, 31).endOf("day");
        const group = "invoice_date:month";
        const rows = await readGroup(this.orm, "account.move", [
            ["move_type", "in", types], ["state", "=", "posted"],
            ["invoice_date", ">=", serializeDate(yStart)], ["invoice_date", "<=", serializeDate(yEnd)],
        ], ["amount_tax_signed:sum"], [group, "move_type"]);
        // month (0..11) -> sales VAT and purchases VAT (returns deducted)
        const months = [...Array(12)].map(() => ({ sales: 0, purchases: 0, count: 0 }));
        for (const row of rows) {
            const from = row.__range && row.__range[group] && row.__range[group].from;
            const m = from ? parseInt(String(from).slice(5, 7), 10) - 1 : -1;
            if (m < 0 || m > 11) {
                continue;
            }
            const v = Math.abs(row.amount_tax_signed || 0);
            const sign = row.move_type === "out_refund" || row.move_type === "in_refund" ? -1 : 1;
            if (row.move_type.startsWith("out_")) {
                months[m].sales += sign * v;
            } else {
                months[m].purchases += sign * v;
            }
            months[m].count += row.__count || 0;
        }
        const current = Math.floor((now.month - 1) / 3);
        return [0, 1, 2, 3].map((q) => {
            const start = DateTime.local(year, q * 3 + 1, 1).startOf("day");
            const end = start.plus({ months: 3 }).minus({ days: 1 }).endOf("day");
            const ms = months.slice(q * 3, q * 3 + 3);
            const sales = ms.reduce((a, x) => a + x.sales, 0);
            const purchases = ms.reduce((a, x) => a + x.purchases, 0);
            return {
                q, year, sales, purchases, net: sales - purchases, months: ms.map((x, k) => ({ ...x, m: q * 3 + k, net: x.sales - x.purchases })),
                current: q === current, future: q > current, past: q < current,
                domain: [["move_type", "in", types], ["state", "=", "posted"],
                    ["invoice_date", ">=", serializeDate(start)], ["invoice_date", "<=", serializeDate(end)]],
            };
        });
    }

    get vatQuarters() {
        const list = this.state.data.vatQuarters;
        if (!list) {
            return null;
        }
        const t = this.tx;
        // height of the month bars: against the biggest month of the year (sales or purchases VAT)
        const max = Math.max(1, ...list.flatMap((v) => v.months.flatMap((x) => [Math.abs(x.sales), Math.abs(x.purchases)])));
        const short = this.isArabic ? t.months : t.months.map((m) => m.slice(0, 3));
        return list.map((v) => ({
            ...v,
            key: "q" + v.q,
            num: String(v.q + 1),
            title: t.quarters[v.q],
            monthBars: v.months.map((x) => ({
                key: "m" + x.m,
                label: short[x.m],
                s: Math.round((Math.abs(x.sales) / max) * 100),
                p: Math.round((Math.abs(x.purchases) / max) * 100),
                tip: `${t.months[x.m]}: ${t.salesTax} ${this.money(x.sales)} – ${t.purchasesTax} ${this.money(x.purchases)}`,
            })),
            big: this.moneySigned(v.net),
            badge: v.net >= 0 ? t.hVatDue : t.hVatCredit,
            credit: v.net < 0,
            salesTax: this.money(v.sales),
            purchasesTax: this.money(v.purchases),
            open: { name: `${t.vatTitle} – ${t.quarters[v.q]} ${v.year}`, model: "account.move", domain: v.domain, context: {} },
        }));
    }
    // progress of the year on the track above the quarters (0..100)
    get vatYearProgress() {
        const now = DateTime.local();
        return Math.round(((now.ordinal - 1) / (now.isInLeapYear ? 366 : 365)) * 100);
    }
    get vatSub() {
        const list = this.state.data.vatQuarters;
        return this.tx.vatSub.replace("{year}", list && list.length ? list[0].year : DateTime.local().year);
    }

    async moveStats(moveType) {
        const base = [["move_type", "=", moveType], ["state", "=", "posted"], ...this.dateDomain("invoice_date")];
        const dueDomain = [...base, ["payment_state", "in", ["not_paid", "partial"]]];
        const overdueDomain = [...dueDomain, ["invoice_date_due", "<", serializeDate(DateTime.local())]];
        const [all, overdue] = await Promise.all([
            this.sum("account.move", base, ["amount_untaxed_signed", "amount_tax_signed", "amount_total_signed", "amount_residual_signed"]),
            this.sum("account.move", overdueDomain, ["amount_residual_signed"]),
        ]);
        const total = Math.abs(all.amount_total_signed);
        const due = Math.abs(all.amount_residual_signed);
        const late = Math.abs(overdue.amount_residual_signed);
        const ctx = { default_move_type: moveType, list_view_ref: TREE_VIEWS[moveType] };
        const paidDomain = [...base, ["payment_state", "in", ["paid", "in_payment", "partial"]]];
        return {
            count: all.count,
            untaxed: Math.abs(all.amount_untaxed_signed),
            tax: Math.abs(all.amount_tax_signed),
            total,
            due,
            paid: Math.max(total - due, 0),
            overdue: late,
            overdueCount: overdue.count,
            notDue: Math.max(due - late, 0),
            open: { model: "account.move", domain: base, context: ctx },
            openDue: { model: "account.move", domain: dueDomain, context: ctx },
            openOverdue: { model: "account.move", domain: overdueDomain, context: ctx },
            openPaid: { model: "account.move", domain: paidDomain, context: ctx },
        };
    }

    /*
     * Sales and invoicing journey: quotations (sale.order draft / sent, date_order) -> sales orders (confirmed) ->
     * shipping and delivery (outgoing transfers done, date_done) -> draft invoices (date: accounting date, always set
     * on drafts) -> posted invoices -> unpaid invoices (not paid / partly paid: the amount still due) -> returned invoices (reversed) -> paid invoices
     * (invoice_date). Without the inventory (Wael 2026-12-04) the sales orders and shipping steps are not shown.
     * A step whose app is not installed (no sales) or not readable stays at 0.
     */
    async pipeline() {
        const t = this.tx;
        const inv = [["move_type", "=", "out_invoice"]];
        const invCtx = { default_move_type: "out_invoice", list_view_ref: TREE_VIEWS.out_invoice };
        const steps = [
            { key: "q", label: t.stepQuotations, icon: "fa-file-text-o", model: "sale.order", field: "amount_total", domain: [["state", "in", ["draft", "sent"]], ...this.datetimeDomain("date_order")], context: { list_view_ref: "sale.view_quotation_tree" } },
            { key: "o", label: t.stepOrders, icon: "fa-shopping-cart", model: "sale.order", field: "amount_total", domain: [["state", "=", "sale"], ...this.datetimeDomain("date_order")], context: {} },
            { key: "s", label: t.stepDeliveries, icon: "fa-truck", model: "stock.picking", field: false, domain: [["picking_type_code", "=", "outgoing"], ["state", "=", "done"], ...this.datetimeDomain("date_done")], context: {} },
            { key: "d", label: t.stepDraftInvoices, icon: "fa-pencil-square-o", model: "account.move", field: "amount_total_signed", domain: [...inv, ["state", "=", "draft"], ...this.dateDomain("date")], context: invCtx },
            { key: "p", label: t.stepPostedInvoices, icon: "fa-check-square-o", model: "account.move", field: "amount_total_signed", domain: [...inv, ["state", "=", "posted"], ...this.dateDomain("invoice_date")], context: invCtx },
            { key: "u", label: t.stepUnpaidInvoices, icon: "fa-clock-o", model: "account.move", field: "amount_residual_signed", domain: [...inv, ["state", "=", "posted"], ["payment_state", "in", ["not_paid", "partial"]], ...this.dateDomain("invoice_date")], context: invCtx },
            // reversed by a credit note (Odoo: payment_state "reversed"): posted = unpaid + returned + paid
            { key: "r", label: t.stepReturnedInvoices, icon: "fa-undo", model: "account.move", field: "amount_total_signed", domain: [...inv, ["state", "=", "posted"], ["payment_state", "=", "reversed"], ...this.dateDomain("invoice_date")], context: invCtx },
            { key: "c", label: t.stepPaidInvoices, icon: "fa-money", model: "account.move", field: "amount_total_signed", domain: [...inv, ["state", "=", "posted"], ["payment_state", "in", ["paid", "in_payment"]], ...this.dateDomain("invoice_date")], context: invCtx },
        ];
        const sums = await Promise.all(steps.map((st) => this.safe(this.sum(st.model, st.domain, st.field ? [st.field] : []))));
        // without the inventory (stock.picking not readable / not installed): no sales orders and no shipping steps
        const noStock = !sums[steps.findIndex((st) => st.key === "s")];
        return steps.map((st, i) => ({
            ...st,
            count: sums[i] ? sums[i].count : 0,
            // shipping has no amount
            amount: st.field ? this.money(sums[i] ? sums[i][st.field] : 0) : "",
            open: sums[i] ? { name: st.label, model: st.model, domain: st.domain, context: st.context } : false,
        })).filter((st) => !(noStock && (st.key === "o" || st.key === "s")));
    }

    /*
     * ZATCA status of the posted customer invoices and credit notes:
     *  1. the field set on the company (x_odo20_zatca_field / x_odo20_zatca_sent_values), any ZATCA module;
     *  2. otherwise automatic: Odoo Saudi e-invoicing (l10n_sa_edi) -> edi_state = "sent";
     *  3. otherwise "not recognised" (only the posted invoices card has figures).
     */
    async zatcaRule() {
        const fields = await this.orm.call("account.move", "fields_get", [], { attributes: ["type"] });
        let name = false;
        let values = [];
        try {
            const [company] = await this.orm.read("res.company", [user.activeCompany.id], ["x_odo20_zatca_field", "x_odo20_zatca_sent_values"]);
            name = (company.x_odo20_zatca_field || "").trim();
            values = (company.x_odo20_zatca_sent_values || "").split(",").map((v) => v.trim()).filter(Boolean);
        } catch {
            name = false;
        }
        if (name && fields[name]) {
            if (fields[name].type === "boolean") {
                return { sent: [[name, "=", true]], notSent: [[name, "=", false]] };
            }
            const vals = values.length ? values : ["sent"];
            // "not in" also matches empty values in Odoo domains
            return { sent: [[name, "in", vals]], notSent: [[name, "not in", vals]] };
        }
        // Odoo 20 Saudi e-invoicing (l10n_sa_edi): ZATCA state of the invoice document
        if (fields.l10n_sa_edi_state) {
            const ok = ["accepted", "warning"];
            return { sent: [["l10n_sa_edi_state", "in", ok]], notSent: [["l10n_sa_edi_state", "not in", ok]] };
        }
        if (fields.edi_state && fields.l10n_sa_chain_index) {
            return { sent: [["edi_state", "=", "sent"]], notSent: [["edi_state", "!=", "sent"]] };
        }
        return null;
    }

    async zatcaGroup(domain) {
        const rows = await readGroup(this.orm, "account.move", domain, ["amount_total_signed:sum", "amount_tax_signed:sum", "invoice_date:min"], ["move_type"]);
        const out = { count: 0, invoices: 0, refunds: 0, total: 0, tax: 0, oldest: false };
        for (const r of rows) {
            const n = r.__count || 0;
            out.count += n;
            if (r.move_type === "out_refund") {
                out.refunds += n;
            } else {
                out.invoices += n;
            }
            out.total += r.amount_total_signed || 0;
            out.tax += r.amount_tax_signed || 0;
            if (r.invoice_date && (!out.oldest || r.invoice_date < out.oldest)) {
                out.oldest = r.invoice_date;
            }
        }
        return out;
    }

    async zatcaStats() {
        const base = [["move_type", "in", ["out_invoice", "out_refund"]], ["state", "=", "posted"], ...this.dateDomain("invoice_date")];
        const rule = await this.safe(this.zatcaRule());
        const posted = await this.zatcaGroup(base);
        const res = { rule: !!rule, base, posted };
        if (rule) {
            res.sentDomain = [...base, ...rule.sent];
            res.notSentDomain = [...base, ...rule.notSent];
            [res.sent, res.notSent] = await Promise.all([this.zatcaGroup(res.sentDomain), this.zatcaGroup(res.notSentDomain)]);
        }
        return res;
    }

    // Buckets of the chart: today -> last 7 days, month -> days, year -> months, all -> years
    chartSpec() {
        const now = DateTime.local();
        const p = this.state.period;
        if (p === "today") {
            return { gran: "day", start: now.minus({ days: 6 }).startOf("day"), end: now.endOf("day") };
        }
        if (p === "month") {
            return { gran: "day", start: now.startOf("month"), end: now.endOf("month") };
        }
        if (p === "year") {
            return { gran: "month", start: now.startOf("year"), end: now.endOf("year") };
        }
        // custom: days up to ~2 months, months up to 2 years, then years
        const r = this.range();
        const days = r.end.diff(r.start, "days").days;
        if (days <= 62) {
            return { gran: "day", start: r.start, end: r.end };
        }
        // buckets start on a month / year boundary, the data stays inside the chosen dates (range)
        if (days <= 731) {
            return { gran: "month", start: r.start.startOf("month"), end: r.end, range: r };
        }
        return { gran: "year", start: r.start.startOf("year"), end: r.end, range: r };
    }

    async seriesFor(moveType, spec) {
        const domain = [["move_type", "=", moveType], ["state", "=", "posted"], ["invoice_date", "!=", false]];
        if (spec.start) {
            domain.push(...this.dateDomain("invoice_date", spec.range || spec));
        }
        const group = `invoice_date:${spec.gran}`;
        const rows = await readGroup(this.orm, "account.move", domain, ["amount_total_signed:sum"], [group]);
        const out = {};
        for (const row of rows) {
            const r = row.__range && row.__range[group];
            if (r && r.from) {
                out[r.from] = Math.abs(row.amount_total_signed || 0);
            }
        }
        return out;
    }

    async chartData() {
        const spec = this.chartSpec();
        const [sales, purchases] = await Promise.all([
            this.safe(this.seriesFor("out_invoice", spec)),
            this.safe(this.seriesFor("in_invoice", spec)),
        ]);
        if (!sales && !purchases) {
            return null;
        }
        // bucket keys
        let keys = [];
        if (spec.start) {
            let d = spec.start;
            while (d <= spec.end) {
                keys.push(d.toISODate());
                d = d.plus(spec.gran === "day" ? { days: 1 } : spec.gran === "month" ? { months: 1 } : { years: 1 });
            }
        } else {
            keys = [...new Set([...Object.keys(sales || {}), ...Object.keys(purchases || {})])].sort();
            if (!keys.length) {
                keys = [DateTime.local().startOf("year").toISODate()];
            }
        }
        const locale = this.isArabic ? "ar-u-nu-latn" : "en";
        const label = (k) => {
            const d = DateTime.fromISO(k).setLocale(locale);
            if (spec.gran === "year") {
                return d.toFormat("yyyy");
            }
            if (spec.gran === "month") {
                return this.state.period === "custom" ? d.toFormat("LLL yy") : d.toFormat("LLL");
            }
            if (this.state.period === "today") {
                return d.toFormat("ccc d");
            }
            return this.state.period === "custom" ? d.toFormat("d/M") : d.toFormat("d");
        };
        const points = keys.map((k) => ({ key: k, label: label(k), s: (sales || {})[k] || 0, p: (purchases || {})[k] || 0 }));
        const max = Math.max(0, ...points.map((x) => Math.max(x.s, x.p)));
        return { points, max, hasSales: !!sales, hasPurchases: !!purchases, empty: max === 0 };
    }

    // ------------------------------------------------------------------ chart geometry
    get chart() {
        const ch = this.state.data.chart;
        if (!ch) {
            return null;
        }
        const { w, h, left, right, top, bottom } = CHART;
        const plotW = w - left - right;
        const plotH = h - top - bottom;
        const niceMax = this.niceMax(ch.max || 1);
        const n = ch.points.length;
        const slot = plotW / n;
        const series = (ch.hasSales ? 1 : 0) + (ch.hasPurchases ? 1 : 0);
        const barW = Math.max(3, Math.min(22, (slot * 0.72) / series));
        const every = n > 16 ? Math.ceil(n / 12) : 1;
        const y = (v) => top + plotH - (v / niceMax) * plotH;
        const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ y: y(niceMax * f), label: this.short(niceMax * f) }));
        const bars = [];
        const labels = [];
        ch.points.forEach((pt, i) => {
            // RTL: first bucket on the right
            const idx = this.isArabic ? n - 1 - i : i;
            const cx = (this.isArabic ? right : left) + slot * idx + slot / 2;
            let x = cx - (barW * series) / 2;
            if (ch.hasSales) {
                bars.push({ key: `s${i}`, x, y: y(pt.s), w: barW, h: Math.max(top + plotH - y(pt.s), pt.s ? 2 : 0), color: C.sales, title: `${pt.label} · ${this.tx.sales}: ${this.money(pt.s)}` });
                x += barW;
            }
            if (ch.hasPurchases) {
                bars.push({ key: `p${i}`, x, y: y(pt.p), w: barW, h: Math.max(top + plotH - y(pt.p), pt.p ? 2 : 0), color: C.purchases, title: `${pt.label} · ${this.tx.purchases}: ${this.money(pt.p)}` });
            }
            if (i % every === 0) {
                labels.push({ key: `l${i}`, x: cx, label: pt.label });
            }
        });
        return {
            w,
            h,
            left,
            right,
            baseY: top + plotH,
            grid,
            bars,
            labels,
            empty: ch.empty,
            hasSales: ch.hasSales,
            hasPurchases: ch.hasPurchases,
            gridX1: this.isArabic ? right : left,
            gridX2: this.isArabic ? w - left : w - right,
            axisX: this.isArabic ? w - left + 8 : left - 8,
            axisAnchor: this.isArabic ? "start" : "end",
        };
    }
    niceMax(v) {
        const exp = Math.pow(10, Math.floor(Math.log10(v)));
        const f = v / exp;
        const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
        return nf * exp;
    }

    // ------------------------------------------------------------------ hero / rings / cards
    moneySigned(value) {
        const v = value || 0;
        return (v < 0 ? "-" : "") + this.money(v);
    }

    // Top boxes: sales, sales returns, net sales, purchases and purchase returns (smaller), net purchases
    get heroTiles() {
        const { sales, salesRet, purch, purchRet } = this.state.data;
        const t = this.tx;
        const out = [];
        const rows = (st, netLabel, totalLabel) => [
            { label: netLabel, value: this.money(st.untaxed) },
            { label: t.tax, value: this.money(st.tax) },
            { label: totalLabel, value: this.money(st.total), strong: true },
        ];
        if (sales) {
            out.push({ key: "s", size: "md", icon: "fa-line-chart", title: t.hSales, rows: rows(sales, t.netSalesRow, t.totalSales), open: { name: t.hSales, ...sales.open } });
        }
        if (salesRet) {
            out.push({ key: "sr", size: "md", icon: "fa-undo", title: t.hSalesReturns, rows: rows(salesRet, t.netReturnsRow, t.totalReturns), open: { name: t.hSalesReturns, ...salesRet.open } });
        }
        if (sales) {
            const r = salesRet || { untaxed: 0, tax: 0, total: 0 };
            out.push({
                key: "ns", size: "md", featured: true, icon: "fa-star", title: t.hNetSales, hint: t.hNetSalesHint,
                big: this.moneySigned(sales.total - r.total),
                rows: [
                    { label: t.untaxedRow, value: this.moneySigned(sales.untaxed - r.untaxed) },
                    { label: t.tax, value: this.moneySigned(sales.tax - r.tax) },
                ],
                open: { name: t.hSales, ...sales.open },
            });
        }
        if (purch) {
            out.push({ key: "p", size: "sm", icon: "fa-shopping-cart", title: t.hPurchases, rows: rows(purch, t.netPurchasesRow, t.totalPurchases), open: { name: t.hPurchases, ...purch.open } });
        }
        // purchase returns, between the purchases and the net VAT (Wael 2026-12-04)
        if (purchRet) {
            out.push({ key: "pr", size: "sm", icon: "fa-undo", title: t.hPurchaseReturns, rows: rows(purchRet, t.netReturnsRow, t.totalReturns), open: { name: t.hPurchaseReturns, ...purchRet.open } });
        }
        // net purchases (purchases - purchase returns), last box (Wael 2026-12-04: the VAT has its own block below)
        if (purch) {
            const r = purchRet || { untaxed: 0, tax: 0, total: 0 };
            out.push({
                key: "np", size: "md", icon: "fa-shopping-cart", title: t.hNetPurchases, hint: t.hNetPurchasesHint,
                big: this.moneySigned(purch.total - r.total),
                rows: [
                    { label: t.untaxedRow, value: this.moneySigned(purch.untaxed - r.untaxed) },
                    { label: t.tax, value: this.moneySigned(purch.tax - r.tax) },
                ],
                open: { name: t.hPurchases, ...purch.open },
            });
        }
        return out;
    }

    ring(stats, paidLabel, title, color) {
        if (!stats) {
            return null;
        }
        const total = stats.total || 0;
        const R = 52;
        const L = 2 * Math.PI * R;
        const parts = [
            { key: "paid", label: paidLabel, value: stats.paid, color, open: stats.openPaid },
            { key: "notdue", label: this.tx.notDue, value: stats.notDue, color: C.notDue, open: stats.openDue },
            { key: "late", label: this.tx.overdue, value: stats.overdue, color: C.overdue, open: stats.openOverdue },
        ];
        let offset = 0;
        const arcs = [];
        for (const p of parts) {
            const len = total ? (p.value / total) * L : 0;
            if (len > 0) {
                arcs.push({ key: p.key, color: p.color, dash: `${len} ${L - len}`, offset: -offset });
            }
            offset += len;
        }
        return {
            title,
            color,
            percent: total ? Math.round((stats.paid / total) * 100) : 0,
            arcs,
            parts: parts.map((p) => ({ ...p, money: this.money(p.value), open: { name: `${title} · ${p.label}`, ...p.open } })),
            R,
            L,
        };
    }
    get rings() {
        const { sales, purch } = this.state.data;
        return [this.ring(sales, this.tx.collected, this.tx.customers, C.sales), this.ring(purch, this.tx.paid, this.tx.vendors, C.purchases)].filter(Boolean);
    }

    get pipelineSteps() {
        const steps = this.state.data.pipeline;
        if (!steps) {
            return null;
        }
        const max = Math.max(1, ...steps.map((s) => s.count));
        return steps.map((s) => ({ ...s, pct: Math.round((s.count / max) * 100) }));
    }

    // Bottom cards: posted invoices, sent to ZATCA, not sent to ZATCA
    get miniCards() {
        const z = this.state.data.zatca;
        if (!z) {
            return [];
        }
        const t = this.tx;
        const ctx = { list_view_ref: TREE_VIEWS.out_invoice };
        const fmtDate = (d) => (d ? DateTime.fromISO(d).setLocale(this.isArabic ? "ar-u-nu-latn" : "en").toFormat("d LLL yyyy") : "—");
        const out = [
            {
                key: "posted", color: C.zPosted, icon: "fa-check-circle", title: t.zPosted,
                value: String(z.posted.count), sub: this.money(z.posted.total),
                open: { name: t.zPosted, model: "account.move", domain: z.base, context: ctx },
                rows: [
                    { label: t.zCustomerInvoices, value: String(z.posted.invoices), open: { name: t.zCustomerInvoices, model: "account.move", domain: [...z.base, ["move_type", "=", "out_invoice"]], context: ctx } },
                    { label: t.zCreditNotes, value: String(z.posted.refunds), open: { name: t.zCreditNotes, model: "account.move", domain: [...z.base, ["move_type", "=", "out_refund"]], context: { list_view_ref: TREE_VIEWS.out_refund } } },
                    { label: t.zTax, value: this.moneySigned(z.posted.tax) },
                ],
            },
        ];
        if (!z.rule) {
            const msg = { message: t.zUnknown, hint: user.isSystem ? t.zUnknownAdmin : "" };
            out.push({ key: "sent", color: C.zIdle, icon: "fa-cloud-upload", title: t.zSent, ...msg, rows: [] });
            out.push({ key: "notsent", color: C.zIdle, icon: "fa-clock-o", title: t.zNotSent, ...msg, rows: [] });
            return out;
        }
        const share = z.posted.count ? Math.round((z.sent.count / z.posted.count) * 100) : 0;
        out.push({
            key: "sent", color: C.zSent, icon: "fa-cloud-upload", title: t.zSent,
            value: String(z.sent.count), sub: this.money(z.sent.total),
            open: { name: t.zSent, model: "account.move", domain: z.sentDomain, context: ctx },
            progress: { label: t.zShare, percent: share },
            rows: [{ label: t.zTax, value: this.moneySigned(z.sent.tax) }],
        });
        const pending = z.notSent.count > 0;
        out.push({
            key: "notsent", color: pending ? C.zNotSent : C.zIdle, icon: pending ? "fa-exclamation-triangle" : "fa-check", title: t.zNotSent,
            value: String(z.notSent.count), sub: pending ? this.money(z.notSent.total) : t.zAllSent, alert: pending,
            open: { name: t.zNotSent, model: "account.move", domain: z.notSentDomain, context: ctx },
            rows: [
                { label: t.zAmount, value: this.moneySigned(z.notSent.total) },
                { label: t.zOldest, value: fmtDate(z.notSent.oldest) },
            ],
        });
        return out;
    }

    get isEmpty() {
        const d = this.state.data;
        return !this.state.loading && !d.sales && !d.purch && !d.salesRet && !d.purchRet && !d.pipeline && !d.zatca;
    }

    // ------------------------------------------------------------------ navigation
    // a quarter of the VAT block: the VAT return of that quarter in the reports (20_500), else its invoices
    async openVatQuarter(v) {
        const q = v.q;
        const from = DateTime.local(v.year, q * 3 + 1, 1);
        const to = from.plus({ months: 3 }).minus({ days: 1 });
        try {
            await this.action.doAction("20_500_reports_dashboard.action_reports", {
                additionalContext: {
                    odo20_section: "accounting", odo20_report: "tax_return",
                    odo20_from: from.toISODate(), odo20_to: to.toISODate(),
                },
            });
        } catch {
            this.open(v.open);
        }
    }

    open(target) {
        if (!target) {
            return;
        }
        this.action.doAction({
            type: "ir.actions.act_window",
            name: target.name,
            res_model: target.model,
            views: [
                [false, "list"],
                [false, "form"],
            ],
            domain: target.domain,
            context: target.context || {},
            target: "current",
        });
    }
}

registry.category("actions").add("20_025_main_dashboard", Odo20HomeDashboard);

// Fixed "Home" tile, first in the tiles bar of the odo20 backend theme (when the theme is installed)
registry.category("odo20_theme_extra_tiles").add("home", {
    sequence: 0,
    name: { ar: "الرئيسية", en: "Home" },
    subtitle: { ar: "نظرة سريعة على أعمالك", en: "A quick look at your business" },
    icon: "home",
    // blue #01509B of the Skye palette (white icon stays readable)
    color: "#01509B",
    action: "20_025_main_dashboard.action_home",
    tag: "20_025_main_dashboard",
    menu: "20_025_main_dashboard.menu_home_root",
});
