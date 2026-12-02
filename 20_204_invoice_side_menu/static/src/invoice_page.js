/**
 * Sales invoices page with a side menu (client action "20_204_invoice_page") — trial design, opened by the
 * "Sales invoice" tile in place of the usual list. Uninstalling the module brings the usual screen back.
 *
 * Side menu:
 *  - Sales invoices: All (home: the invoices as they are + summary of the month), Drafts, Unpaid, Overdue, Paid,
 *    Cancelled. Each one is the Odoo list of account.action_move_out_invoice_type (the 20_200 screen) shown inside
 *    the page with one more domain; opening a record opens its form. Returns are left out (their own tile).
 *  - Reports: the reports of the sales invoices of the reports page (20_500_reports_dashboard), opened there.
 * The "Invoices List" button of the invoice form (20_200) comes back to this page.
 */
import { Component, onWillStart, proxy, useProps } from "@odoo/owl";
import { user } from "@web/core/user";
import { rpc } from "@web/core/network/rpc";
import { makeContext } from "@web/core/context";
import { Domain } from "@web/core/domain";
import { standardActionServiceProps } from "@web/webclient/actions/action_plugin";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { patch } from "@web/core/utils/patch";
import { FormController } from "@web/views/form/form_controller";
import { View } from "@web/views/view";
import { SECTIONS } from "@20_500_reports_dashboard/report_defs";

const { DateTime } = luxon;

// tag of this page, also given to the forms opened from it (the tiles bar keeps the tile active)
const PAGE_TAG = "20_204_invoice_page";
const PAGE_ACTION = "20_204_invoice_side_menu.action_invoice_page";
const LIST_ACTION = "account.action_move_out_invoice_type";
const COLOR = "#2B8A3E";

const TEXTS = {
    ar: {
        title: "فواتير المبيعات",
        reports: "التقارير",
        sub: "فواتير المبيعات بحالتها الحالية، من غير المرتجعات",
        newInvoice: "فاتورة جديدة",
        refresh: "تحديث",
        month: "فواتير هذا الشهر",
        due: "المستحق على العملاء",
        overdue: "المتأخر السداد",
        drafts: "مسودات",
        noAccess: "لا يمكن فتح هذه الصفحة: لا تملك الصلاحية اللازمة.",
        filters: { all: "الجميع", draft: "المسودات", unpaid: "غير المدفوعة", overdue: "المتأخرة السداد", paid: "المدفوعة", cancel: "الملغاة" },
    },
    en: {
        title: "Sales Invoices",
        reports: "Reports",
        sub: "The sales invoices as they are, without the returns",
        newInvoice: "New Invoice",
        refresh: "Refresh",
        month: "Invoiced This Month",
        due: "Due From Customers",
        overdue: "Overdue",
        drafts: "Drafts",
        noAccess: "This page cannot be opened: you do not have the required access.",
        filters: { all: "All", draft: "Drafts", unpaid: "Unpaid", overdue: "Overdue", paid: "Paid", cancel: "Cancelled" },
    },
};

const today = () => DateTime.local().toISODate();
const BASE = [["move_type", "=", "out_invoice"]];
const FILTERS = [
    { key: "all", icon: "receipt_long", color: "#2B8A3E", domain: () => [] },
    { key: "draft", icon: "edit", color: "#868E96", domain: () => [["state", "=", "draft"]] },
    { key: "unpaid", icon: "hourglass_empty", color: "#E8590C", domain: () => [["state", "=", "posted"], ["payment_state", "in", ["not_paid", "partial"]]] },
    { key: "overdue", icon: "warning", color: "#C92A2A", domain: () => [["state", "=", "posted"], ["payment_state", "in", ["not_paid", "partial"]], ["invoice_date_due", "<", today()]] },
    { key: "paid", icon: "check_circle", color: "#1971C2", domain: () => [["state", "=", "posted"], ["payment_state", "in", ["paid", "in_payment"]]] },
    { key: "cancel", icon: "block", color: "#495057", domain: () => [["state", "=", "cancel"]] },
];

// reports of the sales invoices in the reports page: [section, report key]
const REPORTS = [
    ["sales_invoices", "sales_invoices"], ["sales_invoices", "sales_unpaid"], ["sales_invoices", "sales_overdue"],
    ["sales_invoices", "sinv_by_customer"], ["sales_invoices", "sinv_by_product"], ["sales_invoices", "sinv_by_category"],
    ["sales_invoices", "sinv_by_salesperson"], ["sales_invoices", "sinv_by_month"],
    ["tax", "tax_sales"],
    ["finance", "customer_statement"], ["finance", "customer_statement_detailed"], ["finance", "aged_receivable"],
    ["finance", "collections"], ["finance", "customer_balances"],
];

let lastKey = "all";

export class Odo20InvoicePage extends Component {
    static template = "20_204_invoice_side_menu.Page";
    props = useProps(standardActionServiceProps);
    static components = { View };

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.isArabic = (user.lang || "").startsWith("ar");
        this.t = TEXTS[this.isArabic ? "ar" : "en"];
        this.lang = this.isArabic ? "ar" : "en";
        this.filters = FILTERS.map((f) => ({ ...f, label: this.t.filters[f.key] }));
        this.reports = REPORTS.map(([sec, key]) => {
            const s = SECTIONS.find((x) => x.key === sec);
            const r = s && s.reports.find((x) => x.key === key);
            const label = sec === "tax" ? { ar: "ضريبة فواتير المبيعات", en: "VAT of the sales invoices" }[this.lang] : r.name[this.lang];
            return r ? { sec, key, icon: r.kind === "analysis" ? "bar_chart" : (r.kind === "statement" || r.kind === "action" ? "description" : "list_alt"), label, kind: r.kind, action: r.action, context: r.context } : false;
        }).filter(Boolean);
        this.viewProps = false;
        this.baseAction = null;
        this.state = proxy({
            key: lastKey,
            counts: {},
            summary: { month: 0, due: 0, overdue: 0, drafts: 0 },
            currency: "",
            viewReady: false,
            viewError: false,
            viewKey: 0,
        });
        for (const name of ["openFilter", "openReport", "newInvoice", "reload", "fmt"]) {
            this[name] = this[name].bind(this);
        }
        onWillStart(() => Promise.all([this.loadCounts(), this.showFilter(this.state.key)]));
    }

    get current() {
        return this.filters.find((f) => f.key === this.state.key) || this.filters[0];
    }

    async loadCounts() {
        const counts = {};
        await Promise.all(
            this.filters.map(async (f) => {
                counts[f.key] = await this.orm.searchCount("account.move", [...BASE, ...f.domain()]).catch(() => 0);
            })
        );
        this.state.counts = counts;
        const start = DateTime.local().startOf("month").toISODate();
        const sum = async (domain, field) => {
            const rows = await this.orm.formattedReadGroup("account.move", [...BASE, ...domain], [], [`${field}:sum`]).catch(() => []);
            return Math.abs((rows[0] && rows[0][`${field}:sum`]) || 0);
        };
        const unpaid = FILTERS.find((f) => f.key === "unpaid").domain();
        const overdue = FILTERS.find((f) => f.key === "overdue").domain();
        const [month, due, late, company] = await Promise.all([
            sum([["state", "=", "posted"], ["invoice_date", ">=", start]], "amount_total_signed"),
            sum(unpaid, "amount_residual_signed"),
            sum(overdue, "amount_residual_signed"),
            this.orm.read("res.company", [user.activeCompany.id], ["currency_id"]).catch(() => []),
        ]);
        this.state.summary = { month, due, overdue: late, drafts: counts.draft || 0 };
        if (!this.state.currency && company.length && company[0].currency_id) {
            const cur = await this.orm.read("res.currency", [company[0].currency_id[0]], ["symbol"]).catch(() => []);
            this.state.currency = cur.length ? cur[0].symbol : "";
        }
    }

    async showFilter(key) {
        lastKey = key;
        this.state.key = key;
        this.state.viewError = false;
        this.state.viewReady = false;
        try {
            if (!this.baseAction) {
                this.baseAction = await rpc("/web/action/load", { action_id: LIST_ACTION, context: user.context });
            }
            this.viewProps = this.viewPropsOf(this.baseAction, [...BASE, ...this.current.domain()]);
            this.state.viewKey++;
            this.state.viewReady = true;
        } catch {
            this.state.viewError = true;
        }
    }

    viewPropsOf(act, extraDomain) {
        const context = makeContext([user.context, act.context || {}]);
        for (const k of Object.keys(context)) {
            // the filters of the side menu decide what is shown
            if (k.startsWith("search_default_")) {
                delete context[k];
            }
        }
        const domain = Domain.and([act.domain ? new Domain(act.domain).toList(context) : [], extraDomain]).toList();
        const views = (act.views || []).filter(([, type]) => ["list", "kanban", "form"].includes(type));
        const first = views.find(([, type]) => type === "list") || [false, "list"];
        const form = views.find(([, type]) => type === "form");
        const searchId = (act.search_view_id && act.search_view_id[0]) || false;
        const props = {
            resModel: act.res_model,
            type: "list",
            views: [[first[0], "list"], [searchId, "search"]],
            context,
            domain,
            display: { controlPanel: {} },
            selectRecord: (resId) => this.openRecord(resId, form ? form[0] : false, context),
            createRecord: () => this.openRecord(false, form ? form[0] : false, context),
        };
        if (first[0]) {
            props.viewId = first[0];
        }
        return props;
    }

    openRecord(resId, formViewId, context) {
        return this.action.doAction({
            type: "ir.actions.act_window",
            tag: PAGE_TAG,
            res_model: "account.move",
            res_id: resId || undefined,
            views: [[formViewId || false, "form"]],
            context: { ...context, default_move_type: "out_invoice" },
        });
    }

    async openFilter(key) {
        await this.showFilter(key);
    }

    openReport(r) {
        if (r.kind === "action") {
            return this.action.doAction(r.action, { additionalContext: r.context || {} });
        }
        return this.action.doAction({
            type: "ir.actions.client",
            tag: "20_500_reports_dashboard",
            context: { odo20_section: r.sec, odo20_report: r.key },
        });
    }

    newInvoice() {
        return this.openRecord(false, false, { default_move_type: "out_invoice" });
    }

    async reload() {
        await Promise.all([this.loadCounts(), this.showFilter(this.state.key)]);
    }

    fmt(v) {
        return (v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
}

registry.category("actions").add(PAGE_TAG, Odo20InvoicePage);

// the "Sales invoice" tile opens this page (in the place of the tile of the usual list)
registry.category("odo20_theme_extra_tiles").add("sales_invoice_page", {
    sequence: 30,
    name: { ar: "فاتورة مبيعات", en: "Sales Invoice" },
    subtitle: { ar: "فواتير المبيعات وتقاريرها", en: "Sales invoices and their reports" },
    icon: "fa-file-text-o",
    color: COLOR,
    action: PAGE_ACTION,
    tag: PAGE_TAG,
    replaces: LIST_ACTION,
    replacesNames: ["Invoices", "فواتير", "فاتورة مبيعات"],
    ownMenu: true,
});

// the "Invoices List" button of the sales invoice form (20_200) comes back to this page
patch(FormController.prototype, {
    odo20S200OpenList() {
        return this.odo20S200Action.doAction(PAGE_ACTION, { clearBreadcrumbs: true });
    },
});
