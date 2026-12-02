/** 20_501_reports_permissions: the reports page (20_500_reports_dashboard) follows the user's permissions (tab "Reports").
 *  1101 the page, 1102-1110 the sections (1102 also the home page), 1111 Excel, 1112 PDF, 1113 margin and stock value,
 *  1114 reports of all users (without it: own documents only), 1115 open documents from a report, 1121+ each report.
 *  The codes are read once when the page opens (res.users.x_odo20_rep_codes, "*" = administrator). */
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { Odo20Reports } from "@20_500_reports_dashboard/reports";
import { ReportView } from "@20_500_reports_dashboard/report_view";

const MSG = {
    "rep_access": {
        "ar": "ليس لديك صلاحية رقم 1101: الدخول لصفحة التقارير",
        "en": "You do not have permission No. 1101: Open the reports page"
    },
    "rep_export_xlsx": {
        "ar": "ليس لديك صلاحية رقم 1111: تصدير التقارير إلى Excel",
        "en": "You do not have permission No. 1111: Export the reports to Excel"
    },
    "rep_export_pdf": {
        "ar": "ليس لديك صلاحية رقم 1112: تصدير وطباعة التقارير PDF",
        "en": "You do not have permission No. 1112: Export and print the reports as PDF"
    },
    "rep_open_docs": {
        "ar": "ليس لديك صلاحية رقم 1115: فتح المستندات والقيود من التقرير (الضغط على رقم أو صف)",
        "en": "You do not have permission No. 1115: Open the documents and journal items from a report (click on an amount or a line)"
    }
};
// the user field of the models, for "own documents only" (1114); other reports are hidden without 1114
const OWN = {
    "sale.order": "user_id", "sale.report": "user_id", "purchase.order": "user_id", "purchase.report": "user_id",
    "pos.order": "user_id", "pos.session": "user_id", "report.pos.order": "user_id", "pos.payment": "pos_order_id.user_id",
    "account.move": "invoice_user_id", "account.invoice.report": "invoice_user_id", "account.payment": "create_uid",
    "stock.picking": "user_id",
    // fixed assets (20_454) and budgets (20_455): the user who created them
    "x_odo20_asset": "create_uid", "x_odo20_asset_line": "x_asset_id.create_uid",
    "x_odo20_budget": "create_uid", "x_odo20_budget_line": "x_budget_id.create_uid",
};
const MARGIN_FIELDS = ["margin", "price_margin"];
const COST_REPORTS = ["stock_valuation", "stock_moves_value", "cogs", "stock_diff", "stock_adjustments", "stock_aging", "inventory_turnover"];

let PERMS = { all: true, codes: new Set() };
const can = (code) => PERMS.all || PERMS.codes.has(code);

function warn(env, code) {
    const ar = (user.lang || "").startsWith("ar");
    env.services.notification.add(MSG[code][ar ? "ar" : "en"], { type: "warning" });
}

async function loadPerms(orm) {
    try {
        const [rec] = await orm.read("res.users", [user.userId], ["x_odo20_rep_codes"]);
        const v = (rec && rec.x_odo20_rep_codes) || "";
        PERMS = v === "*" ? { all: true, codes: new Set() } : { all: false, codes: new Set(v.split(",").filter(Boolean)) };
    } catch (error) {
        console.error("20_501_reports_permissions: permissions not read", error);
        PERMS = { all: false, codes: new Set() };
    }
}

function adapt(r, margin, all) {
    let out = r;
    if (!margin && r.measures && r.measures.some((m) => MARGIN_FIELDS.includes(m.field))) {
        out = { ...out, measures: r.measures.filter((m) => !MARGIN_FIELDS.includes(m.field)) };
    }
    if (!all) {
        out = { ...out, domain: [...(r.domain || []), [OWN[r.model], "=", user.userId]] };
    }
    return out;
}

patch(Odo20Reports.prototype, {
    async loadAvailable() {
        await Promise.all([super.loadAvailable(...arguments), loadPerms(this.orm)]);
        const ar = this.isArabic ? "ar" : "en";
        this.odo20Notice = false;
        if (!can("rep_access")) {
            this.sections = [];
            this.odo20HasHome = false;
            this.odo20Notice = MSG.rep_access[ar];
            this.state.section = false;
            this.state.report = false;
            return;
        }
        const margin = can("rep_margin");
        const all = can("rep_all_users");
        // each report follows the permission of its section (r.sec: the section it came from, e.g. the VAT reports
        // in the group "Tax reports" of the accounting reports still need 1102)
        this.sections = this.sections.map((s) => ({
            ...s,
            reports: s.reports
                .filter((r) => can("rep_sec_" + (r.sec || s.key)))
                .filter((r) => can("rep_r_" + r.key))
                .filter((r) => margin || !COST_REPORTS.includes(r.key))
                .filter((r) => all || ((r.kind === "docs" || r.kind === "analysis" || r.ownable) && OWN[r.model]))
                .map((r) => adapt(r, margin, all)),
        })).filter((s) => s.reports.length);
        // the home page shows the VAT of the whole company: section 1102 and all users (1114)
        this.odo20HasHome = can("rep_sec_tax") && all;
        const keys = this.sections.map((s) => s.key);
        if (this.state.section && !keys.includes(this.state.section)) {
            this.state.section = false;
            this.state.report = false;
        }
        if (!this.state.section && !this.odo20HasHome) {
            this.state.section = keys[0] || false;
        }
        if (!keys.length && !this.odo20HasHome) {
            this.odo20Notice = this.isArabic ? "لا توجد تقارير متاحة لك. راجع مدير النظام." : "No report is available to you. Please contact your administrator.";
        }
    },
    odo20Can(code) {
        return can(code);
    },
    goHome() {
        if (this.odo20HasHome === false) {
            if (this.sections && this.sections.length) {
                this.openSection(this.state.section || this.sections[0].key);
            }
            return;
        }
        return super.goHome(...arguments);
    },
    async exportHome(format) {
        const code = format === "xlsx" ? "rep_export_xlsx" : "rep_export_pdf";
        if (!can(code)) {
            return warn(this.env, code);
        }
        return super.exportHome(...arguments);
    },
    openItems() {
        if (!can("rep_open_docs")) {
            return warn(this.env, "rep_open_docs");
        }
        return super.openItems(...arguments);
    },
});

patch(ReportView.prototype, {
    odo20Can(code) {
        return can(code);
    },
    async exportExcel() {
        if (!can("rep_export_xlsx")) {
            return warn(this.env, "rep_export_xlsx");
        }
        return super.exportExcel(...arguments);
    },
    async exportPdf() {
        if (!can("rep_export_pdf")) {
            return warn(this.env, "rep_export_pdf");
        }
        return super.exportPdf(...arguments);
    },
    openRecord() {
        if (!can("rep_open_docs")) {
            return warn(this.env, "rep_open_docs");
        }
        return super.openRecord(...arguments);
    },
    openList() {
        if (!can("rep_open_docs")) {
            return warn(this.env, "rep_open_docs");
        }
        return super.openList(...arguments);
    },
});
