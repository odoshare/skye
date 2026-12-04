/**
 * Accounts dashboard (client action "20_450_accounting_dashboard"), opened by the "Accounts" tile of the odo20
 * backend theme (in place of the chart of accounts).
 *
 *  - Header: company, period (this month / quarter / year, last year, custom), refresh.
 *  - Eight figures: revenue, expenses, net profit, cash and banks, receivables, payables, net VAT, custodies;
 *    revenue and expenses compared with the previous period of the same length.
 *  - Charts: revenue / expenses / profit by month; expense distribution; asset composition; cash in / out by month.
 *  - Sections: invoicing, journal entries, cash and bank journals, custodies (accounts named custody / advance),
 *    fixed assets (odo20_assets module, otherwise the fixed asset accounts), budgets (odo20_budget module).
 *  - Quick links: new entry, chart of accounts, journals, receipts, payments, reports (20_500_reports_dashboard), assets,
 *    budgets.
 * Every figure opens its journal items or documents. Posted journal items of the current company only.
 */
import { Component, onWillStart, proxy } from "@odoo/owl";
import { user } from "@web/core/user";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { DateTimeInput } from "@web/core/datetime/datetime_input";

const { DateTime } = luxon;

const INCOME = ["income", "income_other"];
const EXPENSE = ["expense", "expense_depreciation", "expense_direct_cost"];
const PNL = [...INCOME, ...EXPENSE];
// accounts of custodies / employee advances: found by their name (Arabic or English)
const CUSTODY_WORDS = ["عهد", "عهده", "عهدة", "سلف", "سلفة", "custody", "custodies", "advance", "petty"];

const round2 = (v) => Math.round(((v || 0) + Number.EPSILON) * 100) / 100;

const TEXTS = {
    ar: {
        title: "لوحة الحسابات", subtitle: "نظرة شاملة على الوضع المالي", refresh: "تحديث", updated: "آخر تحديث",
        presets: { this_month: "هذا الشهر", this_quarter: "هذا الربع", this_year: "هذه السنة", last_year: "السنة الماضية", custom: "فترة مخصصة" },
        from: "من", to: "إلى", loading: "جارٍ تحميل البيانات…", error: "تعذر تحميل البيانات",
        kpi: {
            revenue: "إجمالي الإيرادات", expenses: "إجمالي المصروفات", profit: "صافي الربح", loss: "صافي الخسارة",
            cash: "النقدية والبنوك", receivable: "مستحقات العملاء", payable: "مستحقات الموردين", vat: "صافي الضريبة المستحقة",
            vatClaim: "صافي الضريبة المستردة", custody: "العهد والسلف",
        },
        vsPrev: "عن الفترة السابقة", margin: "هامش الربح", overdue: "متأخر", atDate: "حتى", accounts: (n) => `${n} حساب`,
        charts: { monthly: "الإيرادات والمصروفات والأرباح شهرياً", expenses: "توزيع المصروفات", assets: "تكوين الأصول", cashflow: "حركة النقدية شهرياً", revenue: "الإيرادات", expense: "المصروفات", profit: "صافي الربح", inflow: "المقبوضات", outflow: "المدفوعات", other: "أخرى", noData: "لا توجد بيانات في هذه الفترة" },
        assetTypes: { cash: "النقدية والبنوك", receivable: "المدينون", current: "أصول متداولة أخرى", prepaid: "مصروفات مدفوعة مقدماً", fixed: "الأصول الثابتة", noncurrent: "أصول غير متداولة" },
        inv: {
            title: "الفوترة", sales: "فواتير المبيعات", bills: "فواتير المشتريات", refunds: "المرتجعات", unpaid: "فواتير غير مسددة",
            overdue: "متأخرة السداد", drafts: "فواتير مسودة", topCustomers: "أعلى العملاء مبيعاً", topVendors: "أعلى الموردين مشتريات", count: (n) => `${n} فاتورة`,
            salesTitle: "فواتير المبيعات", returnsTitle: "مرتجع المبيعات", untaxed: "فواتير بدون ضريبة", tax: "الضريبة", net: "صافي الفواتير",
            paid: "فواتير مسددة", unpaidShort: "فواتير غير مسددة", draftShort: "فواتير مسودة", paidPct: "مسددة", unpaidPct: "غير مسددة",
            netAfter: "صافي المبيعات بعد المرتجعات", period: "الفترة", customers: "أعلى العملاء", topReturns: "أعلى العملاء ارتجاعاً",
            purchasesTitle: "فواتير المشتريات", purchaseReturns: "مرتجع المشتريات", netAfterP: "صافي المشتريات بعد المرتجعات",
            vendors: "أعلى الموردين", topVendBuy: "أعلى الموردين شراءً", topVendRet: "أعلى الموردين ارتجاعاً",
        },
        entries: { title: "القيود اليومية", posted: "قيود مرحّلة", draft: "قيود مسودة", byJournal: "القيود حسب دفتر اليومية", latest: "أحدث القيود", count: (n) => `${n} قيد` },
        cash: { title: "النقدية والبنوك", none: "لا توجد دفاتر نقدية أو بنوك" },
        custody: { title: "العهد والسلف", none: "لا توجد حسابات عهد أو سلف في دليل الحسابات (حساب اسمه فيه «عهد» أو «سلف»).", byPerson: "الأرصدة حسب الموظف" },
        assets: {
            title: "الأصول الثابتة", running: "أصول قيد الإهلاك", gross: "قيمة الأصول", depreciated: "مجمع الإهلاك", book: "القيمة الدفترية",
            periodDep: "إهلاك الفترة", next: "الإهلاك القادم", noModule: "الأرقام هنا من أرصدة حسابات الأصول الثابتة. لإدارة الأصول وجداول الإهلاك يلزم موديول «الأصول الثابتة» وصلاحية استخدامه (923).",
            fromAccounts: "رصيد حسابات الأصول الثابتة", none: "لا توجد أصول بعد",
        },
        budget: { title: "الميزانيات التقديرية", planned: "المخطط", actual: "الفعلي", achieved: "نسبة التحقق", over: "بنود تجاوزت المخطط", none: "لا توجد ميزانية معتمدة", noModule: "مقارنة المخطط بالفعلي تحتاج إلى موديول «الميزانيات التقديرية» وصلاحية استخدامه (930)." },
        links: {
            title: "روابط سريعة", detailedStatement: "كشف حساب تفصيلي", newEntry: "قيد يومية جديد", coa: "دليل الحسابات", journals: "دفاتر اليومية", moves: "القيود اليومية",
            receipt: "سند قبض", payment: "سند صرف", reports: "التقارير", trial: "ميزان المراجعة", ledger: "الأستاذ العام", pnl: "قائمة الدخل",
            bs: "الميزانية العمومية", assets: "الأصول الثابتة", budgets: "الميزانيات التقديرية", taxes: "الضرائب",
        },
        months: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
        monthsShort: ["ينا", "فبر", "مار", "أبر", "ماي", "يون", "يول", "أغس", "سبت", "أكت", "نوف", "ديس"],
    },
    en: {
        title: "Accounts dashboard", subtitle: "The whole financial picture at a glance", refresh: "Refresh", updated: "Updated",
        presets: { this_month: "This month", this_quarter: "This quarter", this_year: "This year", last_year: "Last year", custom: "Custom period" },
        from: "From", to: "To", loading: "Loading data…", error: "The data could not be loaded",
        kpi: {
            revenue: "Total revenue", expenses: "Total expenses", profit: "Net profit", loss: "Net loss",
            cash: "Cash and banks", receivable: "Receivables", payable: "Payables", vat: "Net VAT due", vatClaim: "Net VAT claimable",
            custody: "Custodies and advances",
        },
        vsPrev: "vs previous period", margin: "Profit margin", overdue: "overdue", atDate: "at", accounts: (n) => `${n} account(s)`,
        charts: { monthly: "Revenue, expenses and profit by month", expenses: "Expense distribution", assets: "Asset composition", cashflow: "Cash flow by month", revenue: "Revenue", expense: "Expenses", profit: "Net profit", inflow: "Cash in", outflow: "Cash out", other: "Other", noData: "No data in this period" },
        assetTypes: { cash: "Cash and banks", receivable: "Receivables", current: "Other current assets", prepaid: "Prepayments", fixed: "Fixed assets", noncurrent: "Non-current assets" },
        inv: {
            title: "Invoicing", sales: "Sales invoices", bills: "Vendor bills", refunds: "Returns", unpaid: "Unpaid invoices",
            overdue: "Overdue", drafts: "Draft invoices", topCustomers: "Top customers", topVendors: "Top vendors", count: (n) => `${n} invoice(s)`,
            salesTitle: "Sales invoices", returnsTitle: "Sales returns", untaxed: "Invoices without tax", tax: "Tax", net: "Net invoices",
            paid: "Paid invoices", unpaidShort: "Unpaid invoices", draftShort: "Draft invoices", paidPct: "Paid", unpaidPct: "Unpaid",
            netAfter: "Net sales after returns", period: "Period", customers: "Top customers", topReturns: "Top customers by returns",
            purchasesTitle: "Purchase invoices", purchaseReturns: "Purchase returns", netAfterP: "Net purchases after returns",
            vendors: "Top vendors", topVendBuy: "Top vendors by purchases", topVendRet: "Top vendors by returns",
        },
        entries: { title: "Journal entries", posted: "Posted entries", draft: "Draft entries", byJournal: "Entries by journal", latest: "Latest entries", count: (n) => `${n} entr${n === 1 ? "y" : "ies"}` },
        cash: { title: "Cash and banks", none: "No cash or bank journal" },
        custody: { title: "Custodies and advances", none: "No custody or advance account in the chart of accounts (an account named \"custody\" or \"advance\").", byPerson: "Balances by employee" },
        assets: {
            title: "Fixed assets", running: "Running assets", gross: "Gross value", depreciated: "Accumulated depreciation", book: "Book value",
            periodDep: "Depreciation of the period", next: "Next depreciation", noModule: "The figures here come from the balances of the fixed asset accounts. Managing assets and depreciation boards needs the \"Fixed Assets\" module and its permission (923).",
            fromAccounts: "Balance of the fixed asset accounts", none: "No asset yet",
        },
        budget: { title: "Budgets", planned: "Planned", actual: "Actual", achieved: "Achieved", over: "Lines over budget", none: "No approved budget", noModule: "Comparing planned and actual amounts needs the \"Budgets\" module and its permission (930)." },
        links: {
            title: "Quick links", detailedStatement: "Detailed statement", newEntry: "New journal entry", coa: "Chart of accounts", journals: "Journals", moves: "Journal entries",
            receipt: "Receipt", payment: "Payment", reports: "Reports", trial: "Trial balance", ledger: "General ledger", pnl: "Profit and loss",
            bs: "Balance sheet", assets: "Fixed assets", budgets: "Budgets", taxes: "Taxes",
        },
        months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
        monthsShort: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    },
};


/*
 * Odoo 20 has no read_group: formatted_read_group returns the aggregates as "field:sum" and the date groups as
 * [value, label]. Rows are converted to the Odoo 17 shape used below: field (sum), __count, many2one [id, name],
 * and __range[groupby].from for date groups.
 */
async function readGroup(orm, model, domain, fields, groupby, opts = {}) {
    const aggregates = [...fields, "__count"];
    const kwargs = {};
    if (opts.orderby) {
        const [f, dir] = opts.orderby.split(" ");
        const agg = fields.find((x) => x.split(":")[0] === f);
        kwargs.order = `${agg || f} ${dir || "asc"}`;
    }
    if (opts.limit) {
        kwargs.limit = opts.limit;
    }
    const rows = await orm.formattedReadGroup(model, domain, groupby, aggregates, kwargs);
    return rows.map((row) => {
        const out = { __count: row.__count || 0, __range: {} };
        for (const f of fields) {
            out[f.split(":")[0]] = row[f] || 0;
        }
        for (const g of groupby) {
            const v = row[g];
            if (g.includes(":")) {
                // date group: [first day, label]
                out[g] = v ? v[1] : false;
                out.__range[g] = { from: v ? v[0] : false };
            } else {
                out[g] = v;
            }
        }
        return out;
    });
}

const PALETTE = ["#233D78", "#2267B2", "#7048E8", "#F08C00", "#2B8A3E", "#C2255C", "#5C7CFA", "#868E96"];

export class Odo20AccountsDashboard extends Component {
    static template = "20_450_accounting_dashboard.Page";
    static components = { DateTimeInput };

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.isArabic = (user.lang || "").startsWith("ar");
        this.t = TEXTS[this.isArabic ? "ar" : "en"];
        this.palette = PALETTE;
        // Odoo 20: no "company" service, the current company is user.activeCompany
        this.companyInfo = user.activeCompany;
        const range = this.presetRange("this_year");
        this.state = proxy({
            preset: "this_year", from: range.from, to: range.to, loading: true, error: false, d: null, updated: "",
            // invoicing sections (sales / purchases): own period, starting with the period of the dashboard
            bill: {
                sale: { from: range.from, to: range.to, loading: false, data: null },
                purchase: { from: range.from, to: range.to, loading: false, data: null },
            },
        });
        for (const name of ["fmt", "fmtShort", "pct", "date", "load", "setPreset", "setDate", "go", "openItems", "openTypes", "openAccounts", "openDocs", "openRecord", "openInvoices", "openBilling", "setBillDate", "billDate", "billPeriodText", "link", "barWidth", "maxOf", "donut", "periodText"]) {
            this[name] = this[name].bind(this);
        }
        onWillStart(() => this.load());
    }

    // ---------------------------------------------------------------- period
    get today() {
        return DateTime.local().startOf("day");
    }
    presetRange(p) {
        const t = this.today;
        const q = t.set({ month: 3 * Math.floor((t.month - 1) / 3) + 1 }).startOf("month");
        const r = {
            // up to today (Wael 2026-12-04: from the start of the year to today by default)
            this_month: [t.startOf("month"), t],
            this_quarter: [q, t],
            this_year: [t.startOf("year"), t],
            last_year: [t.minus({ years: 1 }).startOf("year"), t.minus({ years: 1 }).endOf("year")],
        }[p] || [t.startOf("year"), t];
        return { from: r[0].toISODate(), to: r[1].toISODate() };
    }
    get presets() {
        return Object.entries(this.t.presets).map(([key, label]) => ({ key, label }));
    }
    setPreset(key) {
        this.state.preset = key;
        if (key !== "custom") {
            Object.assign(this.state, this.presetRange(key));
            this.load();
        }
    }
    setDate(which, value) {
        if (value) {
            this.state[which] = value.toISODate();
            this.state.preset = "custom";
            this.load();
        }
    }
    get fromDate() {
        return DateTime.fromISO(this.state.from);
    }
    get toDate() {
        return DateTime.fromISO(this.state.to);
    }
    /** End of the balances: the end of the period, or today if the period ends later */
    get asOf() {
        const to = this.toDate;
        return (to > this.today ? this.today : to).toISODate();
    }
    get previousRange() {
        const from = this.fromDate;
        const to = this.toDate;
        if (from.day === 1 && to.plus({ days: 1 }).day === 1) {
            const months = Math.round(to.plus({ days: 1 }).diff(from, "months").months);
            return { from: from.minus({ months }).toISODate(), to: from.minus({ days: 1 }).toISODate() };
        }
        const days = Math.round(to.diff(from, "days").days) + 1;
        return { from: from.minus({ days }).toISODate(), to: from.minus({ days: 1 }).toISODate() };
    }
    periodText() {
        return `⁦${this.fromDate.toFormat("dd/MM/yyyy")} – ${this.toDate.toFormat("dd/MM/yyyy")}⁩`;
    }

    // ---------------------------------------------------------------- invoicing sections
    /** Sales (green, like the sales invoice tile) / purchases (blue, like the purchase invoice tile) */
    billCfg(kind) {
        const t = this.t.inv;
        return kind === "sale"
            ? {
                kind, title: t.salesTitle, icon: "fa-file-text-o", color: "#2B8A3E", invType: "out_invoice", refType: "out_refund",
                inv: { title: t.salesTitle, icon: "fa-arrow-up", color: "#2B8A3E" }, ref: { title: t.returnsTitle, icon: "fa-undo", color: "#C92A2A" },
                netAfter: t.netAfter, top: t.customers, topInv: t.topCustomers, topRef: t.topReturns, topIcon: "fa-trophy",
            }
            : {
                kind, title: t.purchasesTitle, icon: "fa-shopping-bag", color: "#1C7ED6", invType: "in_invoice", refType: "in_refund",
                inv: { title: t.purchasesTitle, icon: "fa-shopping-bag", color: "#1C7ED6" }, ref: { title: t.purchaseReturns, icon: "fa-reply", color: "#A61E4D" },
                netAfter: t.netAfterP, top: t.vendors, topInv: t.topVendBuy, topRef: t.topVendRet, topIcon: "fa-truck",
            };
    }
    billDate(kind, which) {
        return DateTime.fromISO(this.state.bill[kind][which]);
    }
    billPeriodText(kind) {
        const b = this.state.bill[kind];
        return `${DateTime.fromISO(b.from).toFormat("dd/MM/yyyy")} – ${DateTime.fromISO(b.to).toFormat("dd/MM/yyyy")}`;
    }
    setBillDate(kind, which, value) {
        if (value) {
            this.state.bill[kind][which] = value.toISODate();
            this.loadBilling(kind);
        }
    }
    /*
     * One invoicing section: invoices and returns of the period by payment state (without tax, tax, net = total
     * with tax; unpaid = not paid / partly paid, amount = residual; paid = net - residual), drafts of the period
     * (or without date), and the top 5 partners of the invoices and of the returns.
     */
    async loadBilling(kind) {
        const b = this.state.bill[kind];
        const cfg = this.billCfg(kind);
        const cid = user.activeCompany.id;
        const rg = (domain, fields, groupby, opts = {}) => readGroup(this.orm, "account.move", domain, fields, groupby, opts);
        const posted = (mt) => [["company_id", "=", cid], ["state", "=", "posted"], ["move_type", "=", mt], ["invoice_date", ">=", b.from], ["invoice_date", "<=", b.to]];
        const draft = (mt) => [["company_id", "=", cid], ["state", "=", "draft"], ["move_type", "=", mt], "|", ["invoice_date", "=", false], "&", ["invoice_date", ">=", b.from], ["invoice_date", "<=", b.to]];
        const SUMS = ["amount_untaxed_signed:sum", "amount_tax_signed:sum", "amount_total_signed:sum", "amount_residual_signed:sum"];
        b.loading = true;
        try {
            const [invGroups, refGroups, invDraft, refDraft, topInv, topRef] = await Promise.all([
                rg(posted(cfg.invType), SUMS, ["payment_state"]),
                rg(posted(cfg.refType), SUMS, ["payment_state"]),
                rg(draft(cfg.invType), ["amount_total_signed:sum"], []),
                rg(draft(cfg.refType), ["amount_total_signed:sum"], []),
                rg(posted(cfg.invType), ["amount_total_signed:sum"], ["partner_id"], { orderby: `amount_total_signed ${kind === "sale" ? "desc" : "asc"}`, limit: 5 }),
                rg(posted(cfg.refType), ["amount_total_signed:sum"], ["partner_id"], { orderby: `amount_total_signed ${kind === "sale" ? "asc" : "desc"}`, limit: 5 }),
            ]);
            const PAID = ["paid", "in_payment", "reversed"];
            const box = (groups, draftRows) => {
                const sum = (f, pred = () => true) => round2(Math.abs(groups.filter(pred).reduce((s, g) => s + (g[f] || 0), 0)));
                const cnt = (pred = () => true) => groups.filter(pred).reduce((s, g) => s + (g.__count || 0), 0);
                const isPaid = (g) => PAID.includes(g.payment_state);
                const net = sum("amount_total_signed");
                const unpaid = sum("amount_residual_signed", (g) => !isPaid(g));
                return {
                    untaxed: sum("amount_untaxed_signed"), tax: sum("amount_tax_signed"), net, count: cnt(),
                    paid: round2(net - unpaid), paidCount: cnt(isPaid), unpaid, unpaidCount: cnt((g) => !isPaid(g)),
                    draft: round2(Math.abs((draftRows[0] && draftRows[0].amount_total_signed) || 0)), draftCount: (draftRows[0] && draftRows[0].__count) || 0,
                    paidPct: net ? Math.round(((net - unpaid) / net) * 100) : 0,
                };
            };
            const top = (rows) => rows.filter((g) => g.partner_id && round2(g.amount_total_signed))
                .map((g) => ({ id: g.partner_id[0], label: g.partner_id[1], value: round2(Math.abs(g.amount_total_signed)), count: g.__count }));
            b.data = { inv: box(invGroups, invDraft), ref: box(refGroups, refDraft), topInv: top(topInv), topRef: top(topRef) };
        } finally {
            b.loading = false;
        }
    }

    // ---------------------------------------------------------------- formatting
    fmt(v, digits = 2) {
        return new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(round2(v));
    }
    fmtShort(v) {
        return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v || 0);
    }
    pct(v) {
        return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(v || 0)}%`;
    }
    date(iso) {
        return iso ? DateTime.fromISO(String(iso).slice(0, 10)).toFormat("dd/MM/yyyy") : "";
    }

    // ---------------------------------------------------------------- data
    async load() {
        this.state.loading = true;
        this.state.error = false;
        for (const kind of ["sale", "purchase"]) {
            Object.assign(this.state.bill[kind], { from: this.state.from, to: this.state.to });
        }
        try {
            const [d] = await Promise.all([this.fetch(), this.loadBilling("sale"), this.loadBilling("purchase")]);
            this.state.d = d;
            this.state.updated = DateTime.local().toFormat("dd/MM/yyyy HH:mm");
        } catch (e) {
            this.state.error = (e && e.data && e.data.message) || (e && e.message) || String(e);
        } finally {
            this.state.loading = false;
        }
    }

    async fetch() {
        const orm = this.orm;
        const cid = user.activeCompany.id;
        const { from, to } = this.state;
        const asOf = this.asOf;
        const prev = this.previousRange;
        const today = this.today.toISODate();
        const base = [["company_id", "=", cid], ["parent_state", "=", "posted"]];
        const rg = (model, domain, fields, groupby, opts = {}) => readGroup(orm, model, domain, fields, groupby, opts);
        const custodyDomain = [];
        CUSTODY_WORDS.forEach((w, i) => {
            if (i) {
                custodyDomain.unshift("|");
            }
            custodyDomain.push(["name", "ilike", w]);
        });

        // optional modules (assets, budgets): the user can read their model (ir.model itself is for administrators)
        const has = new Set();
        for (const m of ["x_odo20_asset", "x_odo20_budget"]) {
            if (await user.checkAccessRight(m, "read").catch(() => false)) {
                has.add(m);
            }
        }
        // optional pages (ir.model.data itself is for administrators): the reports page (client action registered
        // when 20_500 is installed) and the detailed statement of 20_327 (the user can read its wizard)
        const reportsAction = registry.category("actions").contains("20_500_reports_dashboard") ? ["20_500_reports_dashboard.action_reports"] : [];
        const detailedStatement = (await user.checkAccessRight("x_odo20_partner_statement", "read").catch(() => false))
            ? ["20_327_statement_layout.action_server_statement_detailed_new"] : [];

        const [accounts, periodByAcc, prevByAcc, balByAcc, monthly, cashMonthly, vatRows, custodyAccs, journals,
            salesInv, salesRef, bills, billRef, unpaid, overdue, drafts, topCust, topVend, unpaidBills,
            movesByJournal, draftMoves, latest] = await Promise.all([
            orm.searchRead("account.account", [["company_ids", "in", [cid]]], ["code", "name", "account_type"], { context: { active_test: false } }),
            rg("account.move.line", [...base, ["date", ">=", from], ["date", "<=", to]], ["balance:sum"], ["account_id"]),
            rg("account.move.line", [...base, ["date", ">=", prev.from], ["date", "<=", prev.to], ["account_id.account_type", "in", PNL]], ["balance:sum"], ["account_id"]),
            rg("account.move.line", [...base, ["date", "<=", asOf]], ["balance:sum"], ["account_id"]),
            rg("account.move.line", [...base, ["date", ">=", from], ["date", "<=", to], ["account_id.account_type", "in", PNL]], ["balance:sum"], ["date:month", "account_id"]),
            rg("account.move.line", [...base, ["date", ">=", from], ["date", "<=", to], ["account_id.account_type", "=", "asset_cash"]], ["debit:sum", "credit:sum"], ["date:month"]),
            rg("account.move.line", [...base, ["date", ">=", from], ["date", "<=", to], ["tax_line_id", "!=", false]], ["balance:sum"], []),
            orm.searchRead("account.account", [["company_ids", "in", [cid]], ...custodyDomain], ["code", "name", "account_type"]),
            orm.searchRead("account.journal", [["company_id", "=", cid], ["type", "in", ["bank", "cash"]]], ["name", "type", "default_account_id"]),
            rg("account.move", [["company_id", "=", cid], ["state", "=", "posted"], ["move_type", "=", "out_invoice"], ["invoice_date", ">=", from], ["invoice_date", "<=", to]], ["amount_total_signed:sum"], []),
            rg("account.move", [["company_id", "=", cid], ["state", "=", "posted"], ["move_type", "=", "out_refund"], ["invoice_date", ">=", from], ["invoice_date", "<=", to]], ["amount_total_signed:sum"], []),
            rg("account.move", [["company_id", "=", cid], ["state", "=", "posted"], ["move_type", "=", "in_invoice"], ["invoice_date", ">=", from], ["invoice_date", "<=", to]], ["amount_total_signed:sum"], []),
            rg("account.move", [["company_id", "=", cid], ["state", "=", "posted"], ["move_type", "=", "in_refund"], ["invoice_date", ">=", from], ["invoice_date", "<=", to]], ["amount_total_signed:sum"], []),
            rg("account.move", [["company_id", "=", cid], ["state", "=", "posted"], ["move_type", "=", "out_invoice"], ["payment_state", "in", ["not_paid", "partial"]]], ["amount_residual_signed:sum"], []),
            rg("account.move", [["company_id", "=", cid], ["state", "=", "posted"], ["move_type", "=", "out_invoice"], ["payment_state", "in", ["not_paid", "partial"]], ["invoice_date_due", "<", today]], ["amount_residual_signed:sum"], []),
            rg("account.move", [["company_id", "=", cid], ["state", "=", "draft"], ["move_type", "in", ["out_invoice", "out_refund", "in_invoice", "in_refund"]]], ["amount_total_signed:sum"], []),
            rg("account.move", [["company_id", "=", cid], ["state", "=", "posted"], ["move_type", "=", "out_invoice"], ["invoice_date", ">=", from], ["invoice_date", "<=", to]], ["amount_total_signed:sum"], ["partner_id"], { orderby: "amount_total_signed desc", limit: 5 }),
            rg("account.move", [["company_id", "=", cid], ["state", "=", "posted"], ["move_type", "in", ["in_invoice", "in_refund"]], ["invoice_date", ">=", from], ["invoice_date", "<=", to]], ["amount_untaxed_signed:sum"], ["partner_id"], { orderby: "amount_untaxed_signed asc", limit: 5 }),
            rg("account.move", [["company_id", "=", cid], ["state", "=", "posted"], ["move_type", "=", "in_invoice"], ["payment_state", "in", ["not_paid", "partial"]]], ["amount_residual_signed:sum"], []),
            rg("account.move", [["company_id", "=", cid], ["state", "=", "posted"], ["date", ">=", from], ["date", "<=", to]], ["amount_total_signed:sum"], ["journal_id"]),
            orm.searchCount("account.move", [["company_id", "=", cid], ["state", "=", "draft"]]),
            orm.searchRead("account.move", [["company_id", "=", cid], ["state", "=", "posted"]], ["name", "date", "journal_id", "partner_id", "amount_total_signed", "move_type", "ref"], { order: "date desc, id desc", limit: 5 }),
        ]);

        const type = Object.fromEntries(accounts.map((a) => [a.id, a.account_type]));
        const accName = Object.fromEntries(accounts.map((a) => [a.id, `${a.code} ${a.name}`]));
        const sumBy = (groups, pred, sign = 1) => round2(groups.reduce((s, g) => (g.account_id && pred(type[g.account_id[0]], g.account_id[0]) ? s + sign * (g.balance || 0) : s), 0));
        const isIncome = (t) => INCOME.includes(t);
        const isExpense = (t) => EXPENSE.includes(t);

        // figures
        const revenue = sumBy(periodByAcc, isIncome, -1);
        const expenses = sumBy(periodByAcc, isExpense);
        const prevRevenue = sumBy(prevByAcc, isIncome, -1);
        const prevExpenses = sumBy(prevByAcc, isExpense);
        const custodyIds = new Set(custodyAccs.map((a) => a.id));
        const balance = (pred, sign = 1) => sumBy(balByAcc, pred, sign);
        const cash = balance((t) => t === "asset_cash");
        const receivable = balance((t) => t === "asset_receivable");
        const payable = balance((t) => t === "liability_payable", -1);
        const custody = balance((t, id) => custodyIds.has(id));
        const vat = round2(-((vatRows[0] && vatRows[0].balance) || 0));
        const change = (cur, old) => (old ? round2(((cur - old) / Math.abs(old)) * 100) : null);

        // monthly chart
        const months = [];
        let m = this.fromDate.startOf("month");
        while (m <= this.toDate && months.length < 24) {
            months.push({ key: m.toFormat("yyyy-MM"), label: this.t.monthsShort[m.month - 1], full: `${this.t.months[m.month - 1]} ${m.year}`, revenue: 0, expense: 0, inflow: 0, outflow: 0, from: m.toISODate(), to: m.endOf("month").toISODate() });
            m = m.plus({ months: 1 });
        }
        const monthOf = (g, key) => {
            const r = g.__range && g.__range[key];
            return r && r.from ? r.from.slice(0, 7) : null;
        };
        for (const g of monthly) {
            const mm = months.find((x) => x.key === monthOf(g, "date:month"));
            const tp = g.account_id && type[g.account_id[0]];
            if (mm && tp) {
                if (isIncome(tp)) {
                    mm.revenue += -(g.balance || 0);
                } else if (isExpense(tp)) {
                    mm.expense += g.balance || 0;
                }
            }
        }
        for (const g of cashMonthly) {
            const mm = months.find((x) => x.key === monthOf(g, "date:month"));
            if (mm) {
                mm.inflow += g.debit || 0;
                mm.outflow += g.credit || 0;
            }
        }
        months.forEach((x) => {
            x.revenue = round2(x.revenue);
            x.expense = round2(x.expense);
            x.profit = round2(x.revenue - x.expense);
        });

        // expense distribution (top 6 accounts + other)
        const expAccs = periodByAcc.filter((g) => g.account_id && isExpense(type[g.account_id[0]]) && round2(g.balance))
            .map((g) => ({ id: g.account_id[0], label: accName[g.account_id[0]] || g.account_id[1], value: round2(g.balance) }))
            .sort((a, b) => b.value - a.value);
        const expenseSlices = expAccs.slice(0, 6);
        const rest = round2(expAccs.slice(6).reduce((s, a) => s + a.value, 0));
        if (rest) {
            expenseSlices.push({ id: false, label: this.t.charts.other, value: rest, ids: expAccs.slice(6).map((a) => a.id) });
        }

        // asset composition
        const at = this.t.assetTypes;
        const assetSlices = [
            ["cash", ["asset_cash"]], ["receivable", ["asset_receivable"]], ["current", ["asset_current"]],
            ["prepaid", ["asset_prepayments"]], ["fixed", ["asset_fixed"]], ["noncurrent", ["asset_non_current"]],
        ].map(([k, types]) => ({ key: k, label: at[k], types, value: balance((t) => types.includes(t)) })).filter((s) => s.value > 0);

        // custody balances by partner
        let custodyPeople = [];
        if (custodyAccs.length) {
            const byPartner = await rg("account.move.line", [...base, ["date", "<=", asOf], ["account_id", "in", [...custodyIds]]], ["balance:sum"], ["partner_id"]);
            custodyPeople = byPartner.filter((g) => round2(g.balance)).map((g) => ({ id: g.partner_id && g.partner_id[0], label: g.partner_id ? g.partner_id[1] : "—", value: round2(g.balance) }))
                .sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 8);
        }

        // cash and bank journals
        const balOfAcc = Object.fromEntries(balByAcc.filter((g) => g.account_id).map((g) => [g.account_id[0], round2(g.balance)]));
        const cashJournals = journals.map((j) => ({ id: j.id, name: j.name, type: j.type, accountId: j.default_account_id && j.default_account_id[0], value: (j.default_account_id && balOfAcc[j.default_account_id[0]]) || 0 }));

        // invoicing
        const one = (rows, f) => ({ count: (rows[0] && rows[0].__count) || 0, amount: round2(Math.abs((rows[0] && rows[0][f]) || 0)) });
        const inv = {
            sales: one(salesInv, "amount_total_signed"), salesRefunds: one(salesRef, "amount_total_signed"),
            bills: one(bills, "amount_total_signed"), billRefunds: one(billRef, "amount_total_signed"),
            unpaid: one(unpaid, "amount_residual_signed"), overdue: one(overdue, "amount_residual_signed"),
            unpaidBills: one(unpaidBills, "amount_residual_signed"), drafts: one(drafts, "amount_total_signed"),
            topCustomers: topCust.filter((g) => g.partner_id).map((g) => ({ id: g.partner_id[0], label: g.partner_id[1], value: round2(g.amount_total_signed), count: g.__count })),
            topVendors: topVend.filter((g) => g.partner_id).map((g) => ({ id: g.partner_id[0], label: g.partner_id[1], value: round2(-g.amount_untaxed_signed) })),
        };

        // journal entries
        const byJournal = movesByJournal.filter((g) => g.journal_id).map((g) => ({ id: g.journal_id[0], label: g.journal_id[1], count: g.__count }))
            .sort((a, b) => b.count - a.count);
        const entries = { posted: byJournal.reduce((s, j) => s + j.count, 0), draft: draftMoves, byJournal: byJournal.slice(0, 7), latest };

        // fixed assets
        // fixed assets (20_454_fixed_assets): only for the users of the assets (permission 923)
        let assets = { module: has.has("x_odo20_asset") };
        const fixedAccounts = balance((t) => t === "asset_fixed");
        assets.fromAccounts = fixedAccounts;
        if (assets.module) {
            const [list, periodDep, next] = await Promise.all([
                orm.searchRead("x_odo20_asset", [["x_state", "in", ["open", "close"]]], ["x_name", "x_code", "x_state", "x_value", "x_depreciated", "x_book_value", "x_category_id"]),
                rg("x_odo20_asset_line", [["x_move_id", "!=", false], ["x_date", ">=", from], ["x_date", "<=", to]], ["x_amount:sum"], []),
                orm.searchRead("x_odo20_asset_line", [["x_move_id", "=", false], ["x_asset_id.x_state", "=", "open"]], ["x_date", "x_amount", "x_asset_id"], { order: "x_date, id", limit: 4 }),
            ]);
            const running = list.filter((a) => a.x_state === "open");
            assets = {
                ...assets,
                count: running.length,
                gross: round2(running.reduce((s, a) => s + a.x_value, 0)),
                depreciated: round2(running.reduce((s, a) => s + a.x_depreciated, 0)),
                book: round2(running.reduce((s, a) => s + a.x_book_value, 0)),
                periodDep: round2((periodDep[0] && periodDep[0].x_amount) || 0),
                next,
            };
            assets.progress = assets.gross ? round2((100 * assets.depreciated) / assets.gross) : 0;
        }

        // budgets
        let budgets = { module: has.has("x_odo20_budget"), list: [], over: [] };
        if (budgets.module) {
            const list = await orm.searchRead("x_odo20_budget", [["x_state", "=", "confirm"]], ["x_name", "x_date_from", "x_date_to", "x_planned_total", "x_actual_total", "x_progress"], { order: "x_date_from desc", limit: 4 });
            let over = [];
            if (list.length) {
                const lines = await orm.searchRead("x_odo20_budget_line", [["x_budget_id", "in", list.map((b) => b.id)]], ["x_account_id", "x_planned", "x_actual", "x_progress", "x_over", "x_budget_id"]);
                // over budget (20_455_budgets: expense lines whose committed or actual amount is above the planned one)
                over = lines.filter((l) => l.x_over).sort((a, b) => b.x_progress - a.x_progress).slice(0, 4);
            }
            budgets = { ...budgets, list, over };
        }

        return {
            kpi: {
                revenue, expenses, profit: round2(revenue - expenses), cash, receivable, payable, vat, custody,
                revenueChange: change(revenue, prevRevenue), expensesChange: change(expenses, prevExpenses),
                margin: revenue ? round2(((revenue - expenses) / revenue) * 100) : null,
                custodyCount: custodyAccs.length,
            },
            months, expenseSlices, assetSlices, custodyAccs, custodyPeople, cashJournals, inv, entries, assets, budgets,
            reportsActionId: reportsAction.length ? reportsAction[0] : false,
            // the detailed statement of account (20_327_statement_layout): customer / vendor chosen on its page
            detailedStatementId: detailedStatement.length ? detailedStatement[0] : false,
        };
    }

    // ---------------------------------------------------------------- charts
    get barChart() {
        const months = (this.state.d && this.state.d.months) || [];
        const W = 640;
        const H = 240;
        const rtl = this.isArabic;
        // axis labels on the start side: right in Arabic
        const pad = rtl ? { l: 12, r: 52, t: 14, b: 30 } : { l: 52, r: 12, t: 14, b: 30 };
        const max = Math.max(1, ...months.map((m) => Math.max(m.revenue, m.expense, m.profit)));
        const min = Math.min(0, ...months.map((m) => m.profit));
        const span = max - min || 1;
        const y = (v) => pad.t + ((max - v) / span) * (H - pad.t - pad.b);
        const slot = (W - pad.l - pad.r) / Math.max(1, months.length);
        const bw = Math.max(4, Math.min(18, slot / 3));
        // months from the start side: right to left in Arabic
        const xOf = (i) => (rtl ? W - pad.r - slot * i - slot / 2 : pad.l + slot * i + slot / 2);
        const ticks = [0, 1, 2, 3, 4].map((i) => {
            const v = min + (span * i) / 4;
            return { y: y(v), label: this.fmtShort(v) };
        });
        const bars = months.map((m, i) => {
            const cx = xOf(i);
            return {
                key: m.key, label: m.label, full: m.full, cx, m,
                rev: { x: rtl ? cx + 1 : cx - bw - 1, y: y(Math.max(0, m.revenue)), h: Math.abs(y(m.revenue) - y(0)), w: bw },
                exp: { x: rtl ? cx - bw - 1 : cx + 1, y: y(Math.max(0, m.expense)), h: Math.abs(y(m.expense) - y(0)), w: bw },
                py: y(m.profit),
            };
        });
        const line = bars.map((b) => `${b.cx},${b.py}`).join(" ");
        return { W, H, pad, ticks, bars, line, zero: y(0), labelX: rtl ? W - 4 : 4 };
    }
    get cashChart() {
        const months = (this.state.d && this.state.d.months) || [];
        const W = 640;
        const H = 200;
        const rtl = this.isArabic;
        const pad = rtl ? { l: 12, r: 52, t: 12, b: 28 } : { l: 52, r: 12, t: 12, b: 28 };
        const max = Math.max(1, ...months.map((m) => Math.max(m.inflow, m.outflow)));
        const y = (v) => pad.t + ((max - v) / max) * (H - pad.t - pad.b);
        const slot = (W - pad.l - pad.r) / Math.max(1, months.length);
        const xOf = (i) => (rtl ? W - pad.r - slot * i - slot / 2 : pad.l + slot * i + slot / 2);
        const pts = months.map((m, i) => ({ x: xOf(i), yi: y(m.inflow), yo: y(m.outflow), m }));
        const path = (k) => pts.map((p, i) => `${i ? "L" : "M"}${p.x},${p[k]}`).join(" ");
        const area = (k) => (pts.length ? `${path(k)} L${pts[pts.length - 1].x},${y(0)} L${pts[0].x},${y(0)} Z` : "");
        const ticks = [0, 1, 2, 3].map((i) => ({ y: y((max * i) / 3), label: this.fmtShort((max * i) / 3) }));
        return { W, H, pad, pts, inPath: path("yi"), outPath: path("yo"), inArea: area("yi"), outArea: area("yo"), ticks, labelX: rtl ? W - 4 : 4, base: y(0) };
    }
    donut(slices) {
        const total = slices.reduce((s, x) => s + Math.max(0, x.value), 0);
        const C = 2 * Math.PI * 54;
        let offset = 0;
        return {
            total,
            arcs: slices.map((s, i) => {
                const len = total ? (Math.max(0, s.value) / total) * C : 0;
                const arc = { ...s, color: PALETTE[i % PALETTE.length], dash: `${len} ${C - len}`, offset: -offset, share: total ? (100 * s.value) / total : 0 };
                offset += len;
                return arc;
            }),
        };
    }
    get expenseDonut() {
        return this.donut((this.state.d && this.state.d.expenseSlices) || []);
    }
    get assetDonut() {
        return this.donut((this.state.d && this.state.d.assetSlices) || []);
    }
    barWidth(value, max) {
        return `${max ? Math.max(2, Math.min(100, (100 * Math.abs(value)) / max)) : 0}%`;
    }
    maxOf(list, key = "value") {
        return Math.max(0, ...list.map((x) => Math.abs(x[key] || 0)));
    }

    // ---------------------------------------------------------------- navigation
    go(action, options = {}) {
        return this.action.doAction(action, options);
    }
    openItems(domain, name) {
        const cid = user.activeCompany.id;
        return this.go({
            type: "ir.actions.act_window", name, res_model: "account.move.line", views: [[false, "list"], [false, "form"]], target: "current",
            domain: [["company_id", "=", cid], ["parent_state", "=", "posted"], ...domain], context: { create: false },
        });
    }
    /** Journal items of account types: in the period, or up to the balance date */
    openTypes(types, name, upto) {
        const dom = upto ? [["date", "<=", this.asOf]] : [["date", ">=", this.state.from], ["date", "<=", this.state.to]];
        return this.openItems([["account_id.account_type", "in", types], ...dom], name);
    }
    openAccounts(ids, name, upto) {
        const dom = upto ? [["date", "<=", this.asOf]] : [["date", ">=", this.state.from], ["date", "<=", this.state.to]];
        return this.openItems([["account_id", "in", ids], ...dom], name);
    }
    openDocs(model, domain, name, views = [[false, "list"], [false, "form"]]) {
        return this.go({ type: "ir.actions.act_window", name, res_model: model, views, domain, target: "current" });
    }
    openRecord(model, id) {
        return id && this.go({ type: "ir.actions.act_window", res_model: model, res_id: id, views: [[false, "form"]], target: "current" });
    }
    openInvoices(types, extra, name) {
        const cid = user.activeCompany.id;
        return this.openDocs("account.move", [["company_id", "=", cid], ["move_type", "in", types], ...extra], name);
    }
    /** Invoices of a line of the invoicing panel: mt = out_invoice / out_refund; part = all / paid / unpaid / draft */
    openBilling(kind, mt, part, name, partnerId) {
        const PAID = ["paid", "in_payment", "reversed"];
        const { from, to } = this.state.bill[kind];
        const dom = part === "draft"
            ? [["state", "=", "draft"], "|", ["invoice_date", "=", false], "&", ["invoice_date", ">=", from], ["invoice_date", "<=", to]]
            : [["state", "=", "posted"], ["invoice_date", ">=", from], ["invoice_date", "<=", to],
                ...(part === "paid" ? [["payment_state", "in", PAID]] : part === "unpaid" ? [["payment_state", "not in", PAID]] : [])];
        if (partnerId) {
            dom.push(["partner_id", "=", partnerId]);
        }
        return this.openInvoices([mt], dom, name);
    }
    get periodInvoiceDomain() {
        return [["state", "=", "posted"], ["invoice_date", ">=", this.state.from], ["invoice_date", "<=", this.state.to]];
    }
    get today_iso() {
        return this.today.toISODate();
    }
    /** Quick links */
    link(key) {
        const l = this.t.links;
        const reports = this.state.d && this.state.d.reportsActionId;
        const openReport = (section, report) => this.go({ type: "ir.actions.client", tag: "20_500_reports_dashboard", name: l.reports, context: { odo20_section: section, odo20_report: report } });
        const d_id = () => this.state.d && this.state.d.detailedStatementId;
        switch (key) {
            case "newEntry":
                return this.go({ type: "ir.actions.act_window", res_model: "account.move", views: [[false, "form"]], target: "current", context: { default_move_type: "entry" } });
            case "coa":
                return this.go("account.action_account_form");
            case "journals":
                return this.go("account.action_account_journal_form");
            case "moves":
                return this.go("account.action_move_journal_line");
            case "receipt":
                return this.go("account.action_account_payments");
            case "payment":
                return this.go("account.action_account_payments_payable");
            case "taxes":
                return this.go("account.action_tax_form");
            case "reports":
                return reports && this.go("20_500_reports_dashboard.action_reports");
            case "trial":
                return reports && openReport("accounting", "trial_balance");
            case "ledger":
                return reports && openReport("accounting", "general_ledger");
            case "pnl":
                return reports && openReport("financial", "pnl");
            case "bs":
                return reports && openReport("financial", "balance_sheet");
            case "assets":
                return this.go("20_454_fixed_assets.action_assets");
            case "budgets":
                return this.go("20_455_budgets.action_budgets");
            case "detailedStatement":
                return d_id() && this.go(d_id());
        }
    }
    get quickLinks() {
        const d = this.state.d || {};
        const r = !!d.reportsActionId;
        const l = this.t.links;
        return [
            { key: "newEntry", icon: "fa-plus-circle", label: l.newEntry, primary: true },
            { key: "coa", icon: "fa-sitemap", label: l.coa },
            { key: "journals", icon: "fa-book", label: l.journals },
            { key: "moves", icon: "fa-list-alt", label: l.moves },
            { key: "receipt", icon: "fa-arrow-down", label: l.receipt },
            { key: "payment", icon: "fa-arrow-up", label: l.payment },
            { key: "taxes", icon: "fa-percent", label: l.taxes },
            ...(d.detailedStatementId ? [{ key: "detailedStatement", icon: "fa-file-text-o", label: l.detailedStatement }] : []),
            ...(r ? [
                { key: "trial", icon: "fa-th-list", label: l.trial },
                { key: "ledger", icon: "fa-book", label: l.ledger },
                { key: "pnl", icon: "fa-line-chart", label: l.pnl },
                { key: "bs", icon: "fa-balance-scale", label: l.bs },
                { key: "reports", icon: "fa-bar-chart", label: l.reports },
            ] : []),
            ...(d.assets && d.assets.module ? [{ key: "assets", icon: "fa-building", label: l.assets }] : []),
            ...(d.budgets && d.budgets.module ? [{ key: "budgets", icon: "fa-pie-chart", label: l.budgets }] : []),
        ];
    }
}

registry.category("actions").add("20_450_accounting_dashboard", Odo20AccountsDashboard);

// "Accounts" tile of the odo20 backend theme: opens the accounts page (accounts_page.js; journal entries first,
// with the side menu of the accounting sections, the Odoo menu bar of the app is not shown)
registry.category("odo20_theme_extra_tiles").add("accounts_dashboard", {
    sequence: 40,
    name: { ar: "الحسابات", en: "Accounts" },
    subtitle: { ar: "القيود والحسابات والتقارير", en: "Entries, accounts and reports" },
    icon: "account_tree",
    color: "#8B5A2B",
    action: "20_450_accounting_dashboard.action_accounts_page",
    tag: "20_450_accounting_page",
    replaces: "account.action_account_form",
    replacesNames: ["Accounts", "الحسابات"],
    ownMenu: true,
});

/*
 * Quick links at the top of the side menu of the Accounting / Invoicing app (odo20 backend theme, registry
 * "odo20_side_links"): shown on every screen of the app. The report links need the reports (20_500_reports_dashboard).
 */
const REPORT = (key, ar, en) => ({
    type: "ir.actions.client",
    tag: "20_500_reports_dashboard",
    name: ar,
    context: { odo20_section: "accounting", odo20_report: key },
});
const SIDE_LINKS = [
    ["new_entry", 10, "قيد يومية جديد", "New journal entry", "fa-plus-circle", { primary: true, action: { type: "ir.actions.act_window", res_model: "account.move", views: [[false, "form"]], target: "current", context: { default_move_type: "entry" } } }],
    ["moves", 20, "القيود اليومية", "Journal entries", "fa-list-alt", { action: "account.action_move_journal_line" }],
    ["journals", 30, "دفاتر اليومية", "Journals", "fa-book", { action: "account.action_account_journal_form" }],
    ["coa", 40, "دليل الحسابات", "Chart of accounts", "fa-sitemap", { action: "account.action_account_form" }],
    ["taxes", 50, "الضرائب", "Taxes", "fa-percent", { action: "account.action_tax_form" }],
    ["trial", 60, "ميزان المراجعة", "Trial balance", "fa-th-list", { requires: "20_500_reports_dashboard", report: "trial_balance", action: REPORT("trial_balance", "ميزان المراجعة") }],
    ["ledger", 70, "الأستاذ العام", "General ledger", "fa-book", { requires: "20_500_reports_dashboard", report: "general_ledger", action: REPORT("general_ledger", "الأستاذ العام") }],
    ["pnl", 80, "قائمة الدخل", "Profit and loss", "fa-line-chart", { requires: "20_500_reports_dashboard", report: "pnl", action: REPORT("pnl", "قائمة الدخل") }],
    ["bs", 90, "الميزانية العمومية", "Balance sheet", "fa-balance-scale", { requires: "20_500_reports_dashboard", report: "balance_sheet", action: REPORT("balance_sheet", "الميزانية العمومية") }],
    ["detailed_statement", 95, "كشف حساب تفصيلي", "Detailed statement", "fa-file-text-o", { requires: "20_327_statement_layout", action: "20_327_statement_layout.action_server_statement_detailed_new" }],
];
for (const [key, sequence, ar, en, icon, extra] of SIDE_LINKS) {
    registry.category("odo20_side_links").add(`accounts_${key}`, { sequence, name: { ar, en }, icon, ...extra });
}
