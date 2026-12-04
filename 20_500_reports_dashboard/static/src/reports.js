/**
 * Reports page (client action "20_500_reports_dashboard").
 *
 * Header, then a bar of section buttons (VAT, sales, purchases, sales invoices, purchase invoices, financial
 * reports, inventory, accounting). Without a chosen section the page shows the VAT summary:
 *  1. Current quarter (not due yet, figures up to today): total sales, sales VAT, total purchases,
 *     purchase VAT, VAT due (or claimed).
 *  2. Previous quarter (the return to file), same cards, highlighted in yellow, with the filing deadline.
 *  3. The four quarters before: one row per quarter with the same five figures.
 * A section button shows the cards of its reports; a card opens the report (report_view.js).
 * Sections and reports whose application is not installed (sales, purchases, inventory) are hidden.
 *
 * VAT figures come from the Saudi tax grids (tags of the l10n_sa VAT report): posted journal items of the current
 * company, by accounting date, calendar quarters, net of credit notes (returns).
 *
 * Also registers the "Reports" tile of the odo20 backend theme, in place of its "Reports" tile (invoice analysis).
 */
import { Component, onWillStart, proxy, useProps } from "@odoo/owl";
import { user } from "@web/core/user";
import { standardActionServiceProps } from "@web/webclient/actions/action_plugin";
import { registry } from "@web/core/registry";
import { Dropdown } from "@web/core/dropdown/dropdown";
import { DropdownItem } from "@web/core/dropdown/dropdown_item";
import { useService } from "@web/core/utils/hooks";
import { SECTIONS, OLD_SECTIONS } from "./report_defs";
import { ReportView, loadVatTags, readVat, exportTableExcel, exportTablePdf, SALES, PURCHASES, REFUND_TYPES } from "./report_view";

const { DateTime } = luxon;

const TEXTS = {
    ar: {
        title: "التقارير",
        subtitle: "ضريبة القيمة المضافة حسب الأرباع",
        home: "الرئيسية",
        dashboardTitle: "لوحة التقارير",
        returnToFile: "الإقرار المطلوب تقديمه",
        vatDueOrClaimed: "الضريبة المستحقة أو المستردة",
        status: "الحالة",
        reportsOf: (n) => (n === 1 ? "تقرير واحد" : n === 2 ? "تقريران" : n <= 10 ? `${n} تقارير` : `${n} تقريراً`),
        refresh: "تحديث",
        export: "تصدير",
        pdfPortrait: "PDF طولي",
        pdfLandscape: "PDF عرضي",
        loading: "جارٍ تحميل البيانات…",
        quarters: ["الربع الأول", "الربع الثاني", "الربع الثالث", "الربع الرابع"],
        months: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
        currentTitle: "الربع الحالي",
        currentHint: "لم يحن موعد تقديم إقراره بعد — الأرقام حتى اليوم",
        untilToday: "حتى",
        dueTitle: "الربع السابق — الإقرار المطلوب تقديمه",
        dueHint: "هذا هو الإقرار الذي يُقدَّم الآن لهيئة الزكاة والضريبة والجمارك",
        deadline: "آخر موعد للتقديم",
        daysLeft: (n) => (n === 0 ? "اليوم آخر يوم" : n === 1 ? "باقي يوم واحد" : n === 2 ? "باقي يومان" : `باقي ${n} يوم`),
        overdue: "انتهى موعد التقديم",
        olderTitle: "الأرباع السابقة",
        quarter: "الربع",
        period: "الفترة",
        totalSales: "إجمالي المبيعات",
        salesTax: "ضريبة المبيعات",
        totalPurchases: "إجمالي المشتريات",
        purchTax: "ضريبة المشتريات",
        vatDue: "الضريبة المستحقة",
        vatClaimed: "الضريبة المستردة",
        noTags: "لا توجد في قاعدة البيانات شبكات ضريبة القيمة المضافة السعودية (حزمة المحاسبة السعودية l10n_sa)، فلا يمكن حساب الضريبة.",
        error: "تعذر تحميل البيانات",
        notes: "المصدر: القيود المرحّلة للشركة الحالية حسب تاريخ القيد، بعد خصم المرتجعات. اضغط على أي مبلغ لعرض قيوده.",
    },
    en: {
        title: "Reports",
        subtitle: "VAT by quarter",
        home: "Home",
        dashboardTitle: "Reports dashboard",
        returnToFile: "Return to file",
        vatDueOrClaimed: "VAT due or claimed",
        status: "Status",
        reportsOf: (n) => (n === 1 ? "1 report" : `${n} reports`),
        refresh: "Refresh",
        export: "Export",
        pdfPortrait: "PDF portrait",
        pdfLandscape: "PDF landscape",
        loading: "Loading data…",
        quarters: ["Q1", "Q2", "Q3", "Q4"],
        months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
        currentTitle: "Current quarter",
        currentHint: "Its return is not due yet — figures up to today",
        untilToday: "up to",
        dueTitle: "Previous quarter — return to file",
        dueHint: "This is the return to file now with ZATCA",
        deadline: "Filing deadline",
        daysLeft: (n) => (n === 0 ? "Last day today" : n === 1 ? "1 day left" : `${n} days left`),
        overdue: "Filing deadline passed",
        olderTitle: "Previous quarters",
        quarter: "Quarter",
        period: "Period",
        totalSales: "Total sales",
        salesTax: "Sales VAT",
        totalPurchases: "Total purchases",
        purchTax: "Purchase VAT",
        vatDue: "VAT due",
        vatClaimed: "VAT claimed",
        noTags: "The Saudi VAT tax grids (Saudi accounting package l10n_sa) are not in the database: the VAT cannot be computed.",
        error: "The data could not be loaded",
        notes: "Source: posted journal items of the current company, by accounting date, net of returns. Click an amount to see its journal items.",
    },
};

const qIndex = (year, q) => year * 4 + (q - 1);
const fromIndex = (i) => ({ year: Math.floor(i / 4), q: (i % 4) + 1 });
const qStart = ({ year, q }) => DateTime.local(year, 3 * q - 2, 1);
const qEnd = (qq) => qStart(qq).plus({ months: 3 }).minus({ days: 1 });
const qKey = ({ year, q }) => `${year}-Q${q}`;
const round2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

export class Odo20Reports extends Component {
    static template = "20_500_reports_dashboard.Page";
    props = useProps(standardActionServiceProps);
    static components = { ReportView, Dropdown, DropdownItem };

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.isArabic = (user.lang || "").startsWith("ar");
        this.t = TEXTS[this.isArabic ? "ar" : "en"];
        this.SALES = SALES;
        this.PURCHASES = PURCHASES;
        this.state = proxy({
            loading: true,
            error: false,
            noTags: false,
            data: {},
            // a section / report can be opened directly (action context odo20_section / odo20_report,
            // e.g. from the quick links of the accounts dashboard)
            section: (this.props.action && this.props.action.context && this.props.action.context.odo20_section) || false,
            report: (this.props.action && this.props.action.context && this.props.action.context.odo20_report) || false,
            exporting: false,
            available: false,
        });
        // used inside template event handlers: bound to the component
        for (const name of ["fmt", "netLabel", "quarterName", "openItems", "load", "goHome", "openSection", "openReport", "label", "exportHome"]) {
            this[name] = this[name].bind(this);
        }
        // a period can be given with the report (action context odo20_from / odo20_to, ISO dates), e.g. a quarter of
        // the VAT block of the home page; it is used once, for the report opened with it
        const ctx = (this.props.action && this.props.action.context) || {};
        this.initRange = ctx.odo20_from && ctx.odo20_to && this.state.report ? { from: ctx.odo20_from, to: ctx.odo20_to } : null;
        onWillStart(() => Promise.all([this.load(), this.loadAvailable()]));
    }

    // the definition given to the report view (with the period of the action context the first time)
    get currentReportDef() {
        const def = this.currentReport;
        if (!def || !this.initRange) {
            return def;
        }
        if (!this._initDef || this._initDef.key !== def.key) {
            this._initDef = { ...def, odo20_from: this.initRange.from, odo20_to: this.initRange.to };
        }
        return this._initDef;
    }

    // ---------------- periods ----------------
    get today() {
        return DateTime.local().startOf("day");
    }
    get currentQuarter() {
        const d = this.today;
        return { year: d.year, q: Math.ceil(d.month / 3) };
    }
    shift(qq, n) {
        return fromIndex(qIndex(qq.year, qq.q) + n);
    }
    get previousQuarter() {
        return this.shift(this.currentQuarter, -1);
    }
    get olderQuarters() {
        return [-2, -3, -4, -5].map((n) => this.shift(this.currentQuarter, n));
    }
    quarterName(qq) {
        return `${this.t.quarters[qq.q - 1]} ${qq.year}`;
    }
    quarterMonths(qq) {
        const m = this.t.months;
        return `${m[3 * qq.q - 3]} – ${m[3 * qq.q - 1]}`;
    }
    formatDate(d) {
        return d.toFormat("dd/MM/yyyy");
    }
    periodLabel(qq) {
        return `${this.formatDate(qStart(qq))} – ${this.formatDate(qEnd(qq))}`;
    }
    get deadline() {
        // VAT return: by the last day of the month following the end of the quarter
        return qEnd(this.previousQuarter).plus({ months: 1 }).endOf("month").startOf("day");
    }
    get deadlineStatus() {
        const days = Math.round(this.deadline.diff(this.today, "days").days);
        return days >= 0 ? { late: false, text: this.t.daysLeft(days) } : { late: true, text: this.t.overdue };
    }

    // ---------------- data ----------------
    async load() {
        this.state.loading = true;
        this.state.error = false;
        try {
            const companyId = user.activeCompany.id;
            this.tagInfo = await loadVatTags(this.orm);
            if (!Object.keys(this.tagInfo).length) {
                this.state.noTags = true;
                this.state.data = {};
                return;
            }
            this.state.noTags = false;
            const oldest = this.shift(this.currentQuarter, -5);
            const domain = [
                ["company_id", "=", companyId],
                ["date", ">=", qStart(oldest).toISODate()],
                ["date", "<=", qEnd(this.currentQuarter).toISODate()],
            ];
            const data = {};
            await readVat(this.orm, this.tagInfo, domain, ["date:quarter"], (g, line, key, value) => {
                const range = g.__range && g.__range["date:quarter"];
                if (!range) {
                    return;
                }
                const start = DateTime.fromISO(range.from);
                const qk = qKey({ year: start.year, q: Math.ceil(start.month / 3) });
                const q = (data[qk] = data[qk] || {});
                const l = (q[line] = q[line] || { base: 0, baseR: 0, tax: 0, taxR: 0 });
                l[key] += value;
            });
            this.state.data = data;
        } catch (e) {
            this.state.error = (e && e.data && e.data.message) || (e && e.message) || String(e);
        } finally {
            this.state.loading = false;
        }
    }

    get hasData() {
        return Object.keys(this.state.data).length > 0;
    }

    // Five figures of a quarter, net of credit notes (returns)
    summary(qq) {
        const raw = this.state.data[qKey(qq)] || {};
        const total = (lines, kind) => round2(lines.reduce((acc, n) => {
            const l = raw[n] || { base: 0, baseR: 0, tax: 0, taxR: 0 };
            return acc + l[kind] + l[kind + "R"];
        }, 0));
        const salesTax = total(SALES, "tax");
        const purchTax = total(PURCHASES, "tax");
        return {
            totalSales: total(SALES, "base"),
            salesTax,
            totalPurchases: total(PURCHASES, "base"),
            purchTax,
            net: round2(salesTax - purchTax),
        };
    }

    // ---------------- sections and reports ----------------
    async loadAvailable() {
        const models = [...new Set(SECTIONS.flatMap((s) => [...(s.requires || []), ...s.reports.flatMap((r) => [...(r.requires || []), ...(r.model ? [r.model] : [])])]))];
        // installed and readable by the user (ir.model itself is readable by administrators only)
        const readable = await Promise.all(models.map((m) => user.checkAccessRight(m, "read").catch(() => false)));
        const ok = new Set(models.filter((m, i) => readable[i]));
        const has = (list) => (list || []).every((m) => ok.has(m));
        // reports shown only with a user group (e.g. lots and serial numbers) or with fields of an optional module
        const hidden = new Set();
        await Promise.all(SECTIONS.flatMap((sec) => sec.reports).map(async (r) => {
            if (r.userGroup && !(await user.hasGroup(r.userGroup))) {
                hidden.add(r.key);
            }
            if (r.requiresFields && r.model && ok.has(r.model)) {
                const fields = await this.orm.call(r.model, "fields_get", [r.requiresFields], { attributes: ["type"] }).catch(() => ({}));
                if (r.requiresFields.some((f) => !fields[f])) {
                    hidden.add(r.key);
                }
            }
        }));
        this.sections = SECTIONS.filter((s) => has(s.requires)).map((s) => ({
            ...s, reports: s.reports.filter((r) => !hidden.has(r.key) && has(r.requires) && (!r.model || ok.has(r.model))),
        })).filter((s) => s.reports.length);
        // a report opened directly is found in its section; the old sections (VAT, financial, assets, budgets) are now groups
        if (this.state.report) {
            const sec = this.sections.find((s) => s.reports.some((r) => r.key === this.state.report));
            if (sec) {
                this.state.section = sec.key;
            }
        } else if (this.state.section && OLD_SECTIONS[this.state.section]) {
            this.state.section = OLD_SECTIONS[this.state.section];
        }
        this.state.available = true;
    }
    /** The groups of a section with their reports (a section without groups: one group without a title). */
    groupsOf(section) {
        if (!section.groups) {
            return [{ key: "all", name: false, reports: section.reports }];
        }
        return section.groups.map((g) => ({ ...g, reports: section.reports.filter((r) => r.group === g.key) })).filter((g) => g.reports.length);
    }
    label(l) {
        return l ? l[this.isArabic ? "ar" : "en"] : "";
    }
    goHome() {
        this.initRange = null;
        this.state.section = false;
        this.state.report = false;
    }
    openSection(key) {
        this.initRange = null;
        this.state.section = key;
        this.state.report = false;
    }
    openReport(key) {
        this.initRange = null;
        const s = this.currentSection;
        const r = s && s.reports.find((x) => x.key === key);
        if (r && r.kind === "action") {
            // a page of another module (e.g. the detailed statement of 20_327_statement_layout)
            return this.action.doAction(r.action, { additionalContext: r.context || {} });
        }
        this.state.report = key;
    }
    get currentSection() {
        return (this.sections || []).find((s) => s.key === this.state.section);
    }
    get currentReport() {
        const s = this.currentSection;
        return s && s.reports.find((r) => r.key === this.state.report);
    }

    // ---------------- display ----------------
    fmt(value) {
        const v = round2(value || 0);
        return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
    }
    netLabel(value) {
        return value < 0 ? this.t.vatClaimed : this.t.vatDue;
    }

    // ---------------- drill down ----------------
    /**
     * Journal items of a quarter for the sales (lines 1–5) or purchase (lines 7–11) tax grids.
     * column: "base" (amounts) or "vat" (tax)
     */
    openItems(qq, lines, column, label) {
        const kind = column === "vat" ? "tax" : "base";
        const tagIds = Object.entries(this.tagInfo || {})
            .filter(([, info]) => lines.includes(info.line) && info.kind === kind)
            .map(([id]) => Number(id));
        if (!tagIds.length) {
            return;
        }
        const domain = [
            ["company_id", "=", user.activeCompany.id],
            ["parent_state", "=", "posted"],
            ["date", ">=", qStart(qq).toISODate()],
            ["date", "<=", qEnd(qq).toISODate()],
            ["tax_tag_ids", "in", tagIds],
        ];
        if (column === "amount") {
            domain.push(["move_id.move_type", "not in", REFUND_TYPES]);
        } else if (column === "adjust") {
            domain.push(["move_id.move_type", "in", REFUND_TYPES]);
        }
        this.action.doAction({
            type: "ir.actions.act_window",
            name: `${this.quarterName(qq)} — ${label}`,
            res_model: "account.move.line",
            views: [[false, "list"], [false, "form"]],
            domain,
            context: { create: false, edit: false },
            target: "current",
        });
    }
    /** Excel / PDF of the home page: the six quarters with their five figures */
    async exportHome(format, orientation) {
        const t = this.t;
        const columns = [
            { label: t.quarter, type: "text" }, { label: t.period, type: "text" }, { label: t.status, type: "text" },
            { label: t.totalSales, type: "num" }, { label: t.salesTax, type: "num" },
            { label: t.totalPurchases, type: "num" }, { label: t.purchTax, type: "num" },
            { label: t.vatDueOrClaimed, type: "num" },
        ];
        const row = (qq, note, cls) => {
            const s = this.summary(qq);
            return { level: 0, bold: !!cls, cls: cls || "", values: [this.quarterName(qq), this.quarterMonths(qq), note || "", s.totalSales, s.salesTax, s.totalPurchases, s.purchTax, s.net] };
        };
        const table = {
            columns,
            rows: [row(this.currentQuarter, t.currentTitle, "group"), row(this.previousQuarter, t.returnToFile, "group"), ...this.olderQuarters.map((qq) => row(qq))],
            totals: null,
        };
        const subtitle = [t.subtitle, user.activeCompany.name];
        if (format === "xlsx") {
            exportTableExcel(table, t.title, subtitle.join(" | "), "");
            return;
        }
        this.state.exporting = true;
        try {
            await exportTablePdf(this.orm, this.action, table, t.title, subtitle, this.isArabic, "", orientation);
        } finally {
            this.state.exporting = false;
        }
    }
}

registry.category("actions").add("20_500_reports_dashboard", Odo20Reports);

// "Reports" tile of the odo20 backend theme: takes the place of its "Reports" tile (invoice analysis)
registry.category("odo20_theme_extra_tiles").add("reports", {
    sequence: 50,
    name: { ar: "التقارير", en: "Reports" },
    subtitle: { ar: "الإقرارات الضريبية والتقارير", en: "Tax returns and reports" },
    icon: "fa-bar-chart",
    color: "#1971C2",
    action: "20_500_reports_dashboard.action_reports",
    tag: "20_500_reports_dashboard",
    replaces: "account.action_account_invoice_report_all",
    replacesNames: ["Reports", "تقارير", "التقارير"],
});
