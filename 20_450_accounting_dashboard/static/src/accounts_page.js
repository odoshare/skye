/**
 * Accounts page (client action "20_450_accounting_page"), opened by the "Accounts" tile.
 *
 * A sections bar on top (the main sections as buttons, the financial settings and the reports as lists) and,
 * under it, the chosen section:
 *  - "Overview" (the home of the page): the accounts dashboard of this module, inside the page;
 *  - "Journal entries": summary cards of the month, status tabs, and the Odoo list of
 *    journal entries shown inside the page (search, filters, grouping, new entry... stay as in Odoo);
 *  - every other section is the Odoo screen of that function (its window action, or the window action returned by
 *    its server action) shown inside the page with the Odoo View component; opening a record opens its form;
 *  - the financial reports open the report of the reports page (20_500_reports_dashboard, when installed).
 * Sections the user cannot open, or of applications that are not installed, are hidden.
 */
import { Component, onWillStart, proxy, useProps } from "@odoo/owl";
import { user } from "@web/core/user";
import { rpc } from "@web/core/network/rpc";
import { makeContext } from "@web/core/context";
import { Domain } from "@web/core/domain";
import { standardActionServiceProps } from "@web/webclient/actions/action_plugin";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { View } from "@web/views/view";
import { Dropdown } from "@web/core/dropdown/dropdown";
import { DropdownItem } from "@web/core/dropdown/dropdown_item";
import { Odo20AccountsDashboard } from "./dashboard";

const { DateTime } = luxon;

// tag of this page, also given to the forms opened from it (see openRecord)
const PAGE_TAG = "20_450_accounting_page";

const TEXTS = {
    ar: {
        title: "الحسابات",
        setup: "الإعدادات المالية",
        reports: "التقارير",
        entriesSub: "قيود اليومية لكل المستندات: الفواتير والسندات والقيود اليدوية",
        newEntry: "قيد يومية جديد",
        refresh: "تحديث",
        monthPosted: "قيود مرحّلة هذا الشهر",
        monthTotal: "حركة الشهر",
        drafts: "مسودات بانتظار الترحيل",
        manual: "قيود يدوية هذا الشهر",
        lastEntry: "آخر قيد مرحّل",
        all: "الكل",
        posted: "المرحّلة",
        draft: "المسودات",
        cancel: "الملغاة",
        manualTab: "القيود اليدوية",
        noAccess: "لا يمكن فتح هذه الصفحة: لا تملك الصلاحية اللازمة.",
        none: "—",
        // groups of the reports list (as the reports page)
        acc: "التقارير المحاسبية",
        fin: "التقارير المالية",
        sub: { ledger: "أ. الأستاذ والقيود", partners: "ب. العملاء والموردون", tax: "ج. التقارير الضريبية", budgets: "ز. الميزانيات التقديرية", statements: "أ. القوائم المالية", analysis: "ب. التحليل المالي", ratios: "ج. المؤشرات المالية" },
        sections: {
            entries: "القيود اليومية",
            overview: "لوحة الحسابات",
            coa: "دليل الحسابات",
            journals: "دفاتر اليومية",
            items: "عناصر اليومية",
            assets: "الأصول الثابتة",
            asset_cats: "فئات الأصول",
            budgets: "الميزانيات التقديرية",
            budget_lines: "المخطط مقابل الفعلي",
            taxes: "الضرائب",
            analytic: "مراكز التكلفة",
            currencies: "العملات",
            terms: "شروط السداد",
            settings: "إعدادات المحاسبة",
            trial: "ميزان المراجعة",
            ledger: "دفتر الأستاذ العام",
            pnl: "قائمة الدخل",
            bs: "قائمة المركز المالي",
            journal_rep: "تقرير القيود اليومية",
            partner_ledger: "كشف حساب الأطراف",
            aged_r: "أعمار ديون العملاء",
            aged_p: "أعمار ديون الموردين",
            vat: "تقرير ضريبة القيمة المضافة",
            statement: "كشف حساب تفصيلي",
            allReports: "كل التقارير",
            cashflow: "قائمة التدفقات النقدية",
            equity: "قائمة التغيرات في حقوق الملكية",
            profitability: "تحليل الربحية",
            period_compare: "مقارنة الفترات المالية",
            ratios: "المؤشرات المالية",
            unposted: "تقرير القيود غير المرحّلة",
            vat_summary: "ملخص الإقرارات الضريبية",
            audit: "سجل المراجعة",
        },
    },
    en: {
        title: "Accounts",
        setup: "Financial Settings",
        reports: "Reports",
        entriesSub: "The journal entries of all documents: invoices, vouchers and manual entries",
        newEntry: "New Journal Entry",
        refresh: "Refresh",
        monthPosted: "Posted This Month",
        monthTotal: "Month Movement",
        drafts: "Drafts to Post",
        manual: "Manual Entries This Month",
        lastEntry: "Last Posted Entry",
        all: "All",
        posted: "Posted",
        draft: "Drafts",
        cancel: "Cancelled",
        manualTab: "Manual Entries",
        noAccess: "This page cannot be opened: you do not have the required access.",
        none: "—",
        acc: "Accounting Reports",
        fin: "Financial Reports",
        sub: { ledger: "A. Ledgers and entries", partners: "B. Customers and vendors", tax: "C. Tax reports", budgets: "G. Budgets", statements: "A. Financial statements", analysis: "B. Financial analysis", ratios: "C. Financial ratios" },
        sections: {
            entries: "Journal Entries",
            overview: "Accounts dashboard",
            coa: "Chart of Accounts",
            journals: "Journals",
            items: "Journal Items",
            assets: "Fixed Assets",
            asset_cats: "Asset Categories",
            budgets: "Budgets",
            budget_lines: "Planned vs Actual",
            taxes: "Taxes",
            analytic: "Cost Centers",
            currencies: "Currencies",
            terms: "Payment Terms",
            settings: "Accounting Settings",
            trial: "Trial Balance",
            ledger: "General Ledger",
            pnl: "Profit and Loss",
            bs: "Balance Sheet",
            journal_rep: "Journal Entries Report",
            partner_ledger: "Partner Ledger",
            aged_r: "Aged Receivables",
            aged_p: "Aged Payables",
            vat: "VAT Return",
            statement: "Detailed Statement",
            allReports: "All Reports",
            cashflow: "Cash Flow Statement",
            equity: "Statement of Changes in Equity",
            profitability: "Profitability Analysis",
            period_compare: "Period Comparison",
            ratios: "Financial Ratios",
            unposted: "Unposted Entries",
            vat_summary: "VAT Returns Summary",
            audit: "Audit Trail",
        },
    },
};

const REPORT = (key, section = "accounting") => ({
    type: "ir.actions.client",
    tag: "20_500_reports_dashboard",
    context: { odo20_section: section, odo20_report: key },
});

// sections bar: { group ("" = a button of the bar, setup / reports = an item of that list), key, color (of its icon, as the dashboard cards), icon, xmlid (embedded Odoo screen) | action (opened as a page) | own, group (required
// user group), model (shown only when the user can read it), tag (shown only when that client action exists) }
const MENU = [
    { group: "", key: "overview", color: "#8B5A2B", icon: "bar_chart", own: true }, // brown: colour of the Accounts tile
    { group: "", key: "entries", color: "#364FC7", icon: "receipt_long", own: true, xmlid: "account.action_move_journal_line" },
    { group: "", key: "journals", color: "#1971C2", icon: "book", xmlid: "account.action_account_journal_form" },
    { group: "", key: "items", color: "#5C7CFA", icon: "format_list_bulleted", xmlid: "account.action_account_moves_all" },
    { group: "", key: "coa", color: "#2B8A3E", icon: "account_tree", xmlid: "account.action_account_form" },
    { group: "", key: "assets", color: "#8B5A2B", icon: "business", xmlid: "20_454_fixed_assets.action_assets", model: "x_odo20_asset" },
    { group: "", key: "budgets", color: "#7048E8", icon: "calculate", xmlid: "20_455_budgets.action_budgets", model: "x_odo20_budget" },
    { group: "setup", key: "taxes", color: "#7048E8", icon: "percent", xmlid: "account.action_tax_form" },
    { group: "setup", key: "currencies", color: "#F08C00", icon: "attach_money", xmlid: "base.action_currency_form", userGroup: "base.group_multi_currency" },
    { group: "setup", key: "terms", color: "#E8590C", icon: "event_available", xmlid: "account.action_payment_term_form" },
    { group: "setup", key: "asset_cats", color: "#8B5A2B", icon: "list_alt", xmlid: "20_454_fixed_assets.action_asset_cats", model: "x_odo20_asset_cat" },
    { group: "setup", key: "analytic", color: "#C2255C", icon: "pie_chart", xmlid: "analytic.action_account_analytic_account_form", userGroup: "analytic.group_analytic_accounting" },
    { group: "setup", key: "settings", color: "#868E96", icon: "settings", action: "account.action_account_config", userGroup: "base.group_system" },
    // reports: col (acc = accounting reports, fin = financial reports) and sub (its group), as the reports page
    { group: "reports", col: "acc", sub: "ledger", key: "ledger", color: "#1971C2", icon: "book", action: REPORT("general_ledger"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "acc", sub: "ledger", key: "trial", color: "#1971C2", icon: "balance", action: REPORT("trial_balance"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "acc", sub: "ledger", key: "journal_rep", color: "#364FC7", icon: "receipt_long", action: REPORT("journal_audit"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "acc", sub: "ledger", key: "audit", color: "#868E96", icon: "history", xmlid: "account.action_account_audit_trail_report", userGroup: "base.group_system" },
    { group: "reports", col: "acc", sub: "ledger", key: "unposted", color: "#F08C00", icon: "warning", action: REPORT("unposted"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "acc", sub: "partners", key: "statement", color: "#E8590C", icon: "description", action: "20_327_statement_layout.action_server_statement_detailed_new", model: "x_odo20_partner_statement" },
    { group: "reports", col: "acc", sub: "partners", key: "partner_ledger", color: "#5F3DC4", icon: "group", action: REPORT("partner_ledger"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "acc", sub: "partners", key: "aged_r", color: "#2B8A3E", icon: "hourglass_empty", action: REPORT("aged_receivable"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "acc", sub: "partners", key: "aged_p", color: "#C2255C", icon: "hourglass_empty", action: REPORT("aged_payable"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "acc", sub: "tax", key: "vat", color: "#1971C2", icon: "percent", action: REPORT("tax_return"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "acc", sub: "tax", key: "vat_summary", color: "#1971C2", icon: "calendar_today", action: REPORT("vat_summary"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "acc", sub: "budgets", key: "budget_lines", color: "#7048E8", icon: "view_list", xmlid: "20_455_budgets.action_budget_lines", model: "x_odo20_budget_line" },
    { group: "reports", col: "fin", sub: "statements", key: "bs", color: "#7048E8", icon: "account_balance", action: REPORT("balance_sheet", "financial"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "fin", sub: "statements", key: "pnl", color: "#2B8A3E", icon: "show_chart", action: REPORT("pnl", "financial"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "fin", sub: "statements", key: "cashflow", color: "#1971C2", icon: "table_chart", action: REPORT("cash_flow", "financial"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "fin", sub: "statements", key: "equity", color: "#C2255C", icon: "pie_chart", action: REPORT("equity_changes", "financial"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "fin", sub: "analysis", key: "profitability", color: "#2B8A3E", icon: "show_chart", action: REPORT("profitability", "financial"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "fin", sub: "analysis", key: "period_compare", color: "#1971C2", icon: "swap_horiz", action: REPORT("period_compare", "financial"), tag: "20_500_reports_dashboard" },
    { group: "reports", col: "fin", sub: "ratios", key: "ratios", color: "#5F3DC4", icon: "bar_chart", action: REPORT("ratios", "financial"), tag: "20_500_reports_dashboard" },
];

// the lists of the sections bar
const GROUPS = {
    setup: { color: "#868E96", icon: "settings" },
    reports: { color: "#1971C2", icon: "bar_chart" },
};

const TABS = {
    all: [],
    posted: [["state", "=", "posted"]],
    draft: [["state", "=", "draft"]],
    cancel: [["state", "=", "cancel"]],
    manual: [["move_type", "=", "entry"]],
};

// the last opened section, kept while the page is left for a record and opened again by the breadcrumb
let lastSection = "overview";
let lastTab = "all";

export class Odo20AccountsPage extends Component {
    static template = "20_450_accounting_dashboard.AccountsPage";
    props = useProps(standardActionServiceProps);
    static components = { View, Odo20AccountsDashboard, Dropdown, DropdownItem };

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.isArabic = (user.lang || "").startsWith("ar");
        this.t = TEXTS[this.isArabic ? "ar" : "en"];
        const ctx = (this.props.action && this.props.action.context) || {};
        this.viewProps = false;
        this.baseAction = null;
        this.state = proxy({
            menu: [],
            section: ctx.odo20_section || lastSection,
            tab: lastTab,
            viewReady: false,
            viewError: false,
            viewKey: 0,
            summary: { posted: 0, total: 0, drafts: 0, manual: 0, last: false },
            currency: "",
        });
        for (const name of ["openSection", "setTab", "newEntry", "reload", "fmt"]) {
            this[name] = this[name].bind(this);
        }
        onWillStart(async () => {
            await this.loadMenu();
            if (!this.menuItem(this.state.section) || !this.menuItem(this.state.section).inPage) {
                this.state.section = "overview";
            }
            await this.showSection(this.state.section);
        });
    }

    // ---------------- sections bar ----------------
    async loadMenu() {
        const checks = {};
        await Promise.all(
            MENU.map(async (m) => {
                let ok = true;
                if (m.userGroup) {
                    ok = await user.hasGroup(m.userGroup);
                }
                if (ok && m.model) {
                    ok = await user.checkAccessRight(m.model, "read").catch(() => false);
                }
                if (ok && m.tag) {
                    ok = registry.category("actions").contains(m.tag);
                }
                checks[m.key] = ok;
            })
        );
        const menu = [];
        for (const m of MENU) {
            if (!checks[m.key]) {
                continue;
            }
            let g = menu.find((x) => x.group === m.group);
            if (!g) {
                g = { group: m.group, title: m.group ? this.t[m.group] : this.t.title, ...(GROUPS[m.group] || {}), items: [] };
                menu.push(g);
            }
            g.items.push({ ...m, label: this.t.sections[m.key], inPage: !m.action });
        }
        this.state.menu = menu;
    }

    /** The reports list in two columns (accounting / financial), each with its groups. */
    reportCols(g) {
        const cols = [];
        for (const col of ["acc", "fin"]) {
            const subs = [];
            for (const i of g.items.filter((x) => x.col === col)) {
                let sub = subs.find((x) => x.key === i.sub);
                if (!sub) {
                    sub = { key: i.sub, title: this.t.sub[i.sub], items: [] };
                    subs.push(sub);
                }
                sub.items.push(i);
            }
            if (subs.length) {
                cols.push({ key: col, title: this.t[col], subs });
            }
        }
        return cols;
    }

    openAllReports() {
        return this.action.doAction({ type: "ir.actions.client", tag: "20_500_reports_dashboard", context: { odo20_section: "accounting" } });
    }

    get hasReportsPage() {
        return registry.category("actions").contains("20_500_reports_dashboard");
    }

    menuItem(key) {
        for (const g of this.state.menu) {
            const i = g.items.find((x) => x.key === key);
            if (i) {
                return i;
            }
        }
        return false;
    }

    async openSection(key) {
        const item = this.menuItem(key);
        if (item && item.action) {
            await this.action.doAction(item.action);
            return;
        }
        await this.showSection(key);
    }

    async showSection(key) {
        lastSection = key;
        this.state.section = key;
        this.state.viewError = false;
        this.state.viewReady = false;
        if (key === "overview") {
            return;
        }
        const item = this.menuItem(key);
        try {
            if (key === "entries") {
                await Promise.all([this.loadSummary(), this.loadEntries()]);
            } else {
                this.viewProps = this.viewPropsOf(await this.loadAction(item.xmlid));
            }
            this.state.viewKey++;
            this.state.viewReady = true;
        } catch {
            this.state.viewError = true;
        }
    }

    /** The window action of an xml id (a server action is run to get the window action it returns). */
    async loadAction(xmlid) {
        let act = await rpc("/web/action/load", { action_id: xmlid, context: user.context });
        if (act && act.type === "ir.actions.server") {
            act = await rpc("/web/action/run", { action_id: act.id, context: user.context });
        }
        if (!act || act.type !== "ir.actions.act_window") {
            throw new Error("not a window action");
        }
        return act;
    }

    /** View props of a window action shown inside the page (extraDomain: added to its domain). */
    viewPropsOf(act, extraDomain = [], dropDefaults = []) {
        const context = makeContext([user.context, act.context || {}]);
        for (const k of dropDefaults) {
            delete context[k];
        }
        const domain = Domain.and([act.domain ? new Domain(act.domain).toList(context) : [], extraDomain]).toList();
        const views = (act.views || []).filter(([, type]) => ["list", "kanban", "form", "pivot", "graph"].includes(type));
        const first = views.find(([, type]) => type === "list") || views[0] || [false, "list"];
        const form = views.find(([, type]) => type === "form");
        const searchId = (act.search_view_id && act.search_view_id[0]) || false;
        const props = {
            resModel: act.res_model,
            type: first[1],
            views: [[first[0], first[1]], [searchId, "search"]],
            context,
            domain,
            display: { controlPanel: {} },
            selectRecord: (resId) => this.openRecord(act.res_model, resId, form ? form[0] : false, context),
            createRecord: () => this.openRecord(act.res_model, false, form ? form[0] : false, context),
        };
        if (first[0]) {
            props.viewId = first[0];
        }
        if (context.group_by) {
            props.groupBy = typeof context.group_by === "string" ? [context.group_by] : context.group_by;
        }
        return props;
    }

    openRecord(resModel, resId, formViewId, context) {
        return this.action.doAction({
            type: "ir.actions.act_window",
            // tag of this page: the tiles bar keeps its tile active (and no app menus) on the opened form
            tag: PAGE_TAG,
            res_model: resModel,
            res_id: resId || undefined,
            views: [[formViewId || false, "form"]],
            context,
        });
    }

    // ---------------- journal entries ----------------
    async loadEntries() {
        if (!this.baseAction) {
            this.baseAction = await this.loadAction("account.action_move_journal_line");
        }
        // the status comes from the tabs: the default "Posted" filter of the Odoo action is not applied
        this.viewProps = this.viewPropsOf(this.baseAction, TABS[this.state.tab] || [], ["search_default_posted"]);
    }

    async loadSummary() {
        const start = DateTime.local().startOf("month").toISODate();
        const month = [["date", ">=", start]];
        const [posted, drafts, manual, totals, last, company] = await Promise.all([
            this.orm.searchCount("account.move", [...month, ["state", "=", "posted"]]),
            this.orm.searchCount("account.move", [["state", "=", "draft"]]),
            this.orm.searchCount("account.move", [...month, ["state", "=", "posted"], ["move_type", "=", "entry"]]),
            this.orm.formattedReadGroup("account.move", [...month, ["state", "=", "posted"]], [], ["amount_total_signed:sum"]).catch(() => []),
            this.orm.searchRead("account.move", [["state", "=", "posted"]], ["name", "date"], { order: "date desc, id desc", limit: 1 }),
            this.orm.read("res.company", [user.activeCompany.id], ["currency_id"]).catch(() => []),
        ]);
        let total = 0;
        if (totals.length) {
            total = Math.abs(totals[0]["amount_total_signed:sum"] || 0);
        }
        this.state.summary = { posted, drafts, manual, total, last: last.length ? last[0] : false };
        if (!this.state.currency && company.length && company[0].currency_id) {
            const cur = await this.orm.read("res.currency", [company[0].currency_id[0]], ["symbol"]).catch(() => []);
            this.state.currency = cur.length ? cur[0].symbol : "";
        }
    }

    get tabs() {
        const t = this.t;
        return [
            { key: "all", label: t.all },
            { key: "posted", label: t.posted },
            { key: "draft", label: t.draft },
            { key: "cancel", label: t.cancel },
            { key: "manual", label: t.manualTab },
        ];
    }

    async setTab(key) {
        lastTab = key;
        this.state.tab = key;
        if (this.state.section !== "entries") {
            await this.showSection("entries");
            return;
        }
        await this.loadEntries();
        this.state.viewKey++;
    }

    newEntry() {
        return this.action.doAction({
            type: "ir.actions.act_window",
            // tag of this page: the tiles bar keeps its tile active (and no app menus) on the opened form
            tag: PAGE_TAG,
            res_model: "account.move",
            views: [[false, "form"]],
            context: { default_move_type: "entry" },
        });
    }

    async reload() {
        await this.showSection(this.state.section);
    }

    fmt(v) {
        return (v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    formatDate(d) {
        return d ? DateTime.fromISO(d).toFormat("dd/MM/yyyy") : this.t.none;
    }
}

registry.category("actions").add("20_450_accounting_page", Odo20AccountsPage);
