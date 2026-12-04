/*
 * Skye list export (20_132_list_export): "Export" menu (تصدير) in the control panel of every list screen, exactly as the list:
 *  - Columns: the columns shown in the list, in the same order and with the same titles.
 *  - Records: the selected records if any (or all of them when "select all" is used), otherwise all the
 *    records of the current search / filters (every page, not only the one shown), in the list order.
 *  - Excel / CSV: Odoo's own export (/web/export/xlsx | csv); Excel keeps the grouping of the list.
 *  - PDF: a table built here with the values formatted like the list (names, labels, dates, amounts with
 *    currency) and the totals of the summed columns; stored in a temporary x_odo20_list_export document and
 *    printed by the report "List (PDF)" (landscape when there are more than 7 columns), with the header / footer
 *    of the "Design" module when installed.
 * The list renderer of the screen registers itself on its search model so the menu can read its columns.
 * Owl 3 (Odoo 20).
 */
import { Component, onMounted, onWillUnmount, proxy } from "@odoo/owl";
import { patch } from "@web/core/utils/patch";
import { registry } from "@web/core/registry";
import { useBus, useService } from "@web/core/utils/hooks";
import { user } from "@web/core/user";
import { render } from "@web/owl2/utils";
import { download } from "@web/core/network/download";
import { Dropdown } from "@web/core/dropdown/dropdown";
import { DropdownItem } from "@web/core/dropdown/dropdown_item";
import { ListRenderer } from "@web/views/list/list_renderer";
import { ControlPanel } from "@web/search/control_panel/control_panel";
import { deserializeDate, deserializeDateTime, formatDate, formatDateTime } from "@web/core/l10n/dates";
import { formatFloat, formatInteger, formatMonetary } from "@web/views/fields/formatters";

const IS_AR = (user.lang || "").startsWith("ar");
const T = IS_AR
    ? {
          export: "تصدير",
          all: (n) => `كل النتائج (${n})`,
          selected: (n) => `المحدد فقط (${n})`,
          pdf: "PDF",
          pdfPortrait: "PDF طولي",
          pdfLandscape: "PDF عرضي",
          excel: "Excel",
          csv: "CSV",
          busy: "جارٍ التصدير…",
          printed: "تاريخ الطباعة",
          records: "عدد السجلات",
          filters: "التصفية",
          total: "الإجمالي",
          serial: "م",
          tooMany: (n) => `عدد السجلات كبير (${n}). يُصدَّر في ملف PDF أول 5000 سجل فقط؛ استخدم Excel للكل.`,
          noColumns: "لا توجد أعمدة للتصدير.",
      }
    : {
          export: "Export",
          all: (n) => `All results (${n})`,
          selected: (n) => `Selected only (${n})`,
          pdf: "PDF",
          pdfPortrait: "PDF portrait",
          pdfLandscape: "PDF landscape",
          excel: "Excel",
          csv: "CSV",
          busy: "Exporting…",
          printed: "Printed on",
          records: "Records",
          filters: "Filters",
          total: "Total",
          serial: "#",
          tooMany: (n) => `Too many records (${n}). The PDF holds the first 5000 only; use Excel for all of them.`,
          noColumns: "No column to export.",
      };
const PDF_LIMIT = 5000;
const NUMERIC = new Set(["integer", "float", "monetary"]);
const RENDERERS = new WeakMap(); // search model -> list renderer of the screen
const EVENT = "ODO20-LIST-EXPORT";

const esc = (s) =>
    String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

patch(ListRenderer.prototype, {
    setup() {
        super.setup(...arguments);
        const sm = this.env.searchModel;
        if (sm && this.env.config && this.env.config.viewType === "list" && !this.env.config.isX2Many && !this.props.nestedKeyOptionalFieldsData) {
            RENDERERS.set(sm, this);
            sm.trigger(EVENT);
            // the export menu may not listen yet while the screen is built (first opening): tell it again once shown
            onMounted(() => {
                if (RENDERERS.get(sm) === this) {
                    sm.trigger(EVENT);
                }
            });
            onWillUnmount(() => {
                if (RENDERERS.get(sm) === this) {
                    RENDERERS.delete(sm);
                }
            });
        }
    },
});

// Title of the document number column (the field "name"): Odoo calls it "Number" (عدد in Arabic), here it is named by
// the kind of document of the screen (Wael 2026-12-04)
const NUMBER_LABELS = {
    out_invoice: ["رقم الفاتورة", "Invoice number"],
    in_invoice: ["رقم الفاتورة", "Invoice number"],
    out_refund: ["رقم فاتورة المرتجع", "Return invoice number"],
    in_refund: ["رقم فاتورة المرتجع", "Return invoice number"],
    out_receipt: ["رقم الإيصال", "Receipt number"],
    in_receipt: ["رقم الإيصال", "Receipt number"],
    entry: ["رقم القيد", "Entry number"],
    inbound: ["رقم سند القبض", "Receipt voucher number"],
    outbound: ["رقم سند الصرف", "Payment voucher number"],
    payment: ["رقم السند", "Voucher number"],
    "sale.order": ["رقم عرض السعر", "Quotation number"],
    "purchase.order": ["رقم أمر الشراء", "Purchase order number"],
    "stock.picking": ["رقم الإذن", "Transfer number"],
    "pos.order": ["رقم الطلب", "Order number"],
    other: ["الرقم", "Number"],
};
function numberLabel(list) {
    const ctx = list.context || {};
    let key;
    if (list.resModel === "account.move") {
        key = ctx.default_move_type || "entry";
    } else if (list.resModel === "account.payment") {
        key = ctx.default_payment_type || "payment";
    } else {
        key = list.resModel;
    }
    const label = NUMBER_LABELS[key] || NUMBER_LABELS.other;
    return IS_AR ? label[0] : label[1];
}
const NUMBER_MODELS = new Set(["account.move", "account.payment", "sale.order", "purchase.order", "stock.picking", "pos.order"]);

export class Odo20ListExport extends Component {
    static template = "20_132_list_export.Menu";
    static components = { Dropdown, DropdownItem };

    setup() {
        this.t = T;
        this.orm = useService("orm");
        this.actionService = useService("action");
        this.notification = useService("notification");
        this.state = proxy({ busy: false });
        if (this.env.searchModel) {
            useBus(this.env.searchModel, EVENT, () => render(this));
            // the list may have been shown before this menu listened (first opening of a screen): check once shown
            onMounted(() => {
                if (this.renderer) {
                    render(this);
                }
            });
        }
    }

    get renderer() {
        return this.env.searchModel ? RENDERERS.get(this.env.searchModel) : null;
    }
    get list() {
        return this.renderer && this.renderer.props.list;
    }
    get total() {
        const list = this.list;
        if (!list) return 0;
        return list.isGrouped ? list.recordCount || 0 : list.count || 0;
    }
    get selectedCount() {
        const list = this.list;
        if (!list) return 0;
        if (list.isDomainSelected) return this.total;
        return (list.selection || []).length;
    }
    get scopeLabel() {
        return this.selectedCount ? T.selected(this.selectedCount) : T.all(this.total);
    }

    // Columns shown in the list, in order
    columns() {
        const r = this.renderer;
        const fields = (r.props.list && r.props.list.fields) || {};
        // Odoo 20: the shown columns are renderer.columns
        return (r.columns || [])
            .filter((c) => c.type === "field" && fields[c.name] && c.widget !== "handle")
            .map((c) => ({ name: c.name, label: c.label || fields[c.name].string, field: fields[c.name], column: c }))
            .map((c) => {
                // the document number: named by the kind of document (Odoo: "Number" / عدد)
                const list = r.props.list;
                if (c.name === "name" && list && NUMBER_MODELS.has(list.resModel)) {
                    return { ...c, label: numberLabel(list), isNumber: true };
                }
                return c;
            })
            // the document number comes first (after the serial)
            .sort((a, b) => (b.isNumber ? 1 : 0) - (a.isNumber ? 1 : 0));
    }
    // Records: selected ids, or the domain of the current search
    scope() {
        const list = this.list;
        if (!list.isDomainSelected && list.selection && list.selection.length) {
            return { ids: list.selection.map((rec) => rec.resId), domain: [["id", "in", list.selection.map((rec) => rec.resId)]] };
        }
        return { ids: false, domain: list.domain };
    }

    // ---------------------------------------------------------------- Excel / CSV (Odoo's export)
    async exportFile(format) {
        const cols = this.columns();
        if (!cols.length) {
            return this.notification.add(T.noColumns, { type: "warning" });
        }
        const list = this.list;
        const { ids } = this.scope();
        this.state.busy = true;
        try {
            await download({
                data: {
                    data: JSON.stringify({
                        import_compat: false,
                        context: list.context,
                        domain: list.domain,
                        fields: cols.map((c) => ({ name: c.name, label: c.label, store: c.field.store, type: c.field.type })),
                        groupby: format === "xlsx" ? list.groupBy || [] : [],
                        ids,
                        model: list.resModel,
                        // header of the Excel sheet (20_142_excel_style): title of the screen and filters
                        odo20_title: (this.env.config.getDisplayName && this.env.config.getDisplayName()) || "",
                        odo20_filters: (this.env.searchModel.facets || []).map((f) => (f.values || []).join(" / ")).filter(Boolean).join(" · "),
                    }),
                },
                url: `/web/export/${format}`,
            });
        } finally {
            this.state.busy = false;
        }
    }

    // ---------------------------------------------------------------- PDF
    currencyField(c) {
        return (c.column.options && c.column.options.currency_field) || c.field.currency_field || "currency_id";
    }
    format(c, rec) {
        const v = rec[c.name];
        const type = c.field.type;
        if (type === "many2one") return v ? v.display_name || "" : "";
        if (type === "one2many" || type === "many2many") return (v || []).map((x) => x.display_name).join("، ");
        if (type === "selection") {
            const opt = (c.field.selection || []).find((o) => o[0] === v);
            return opt ? opt[1] : "";
        }
        if (type === "boolean") return v ? "✓" : "";
        if (type === "date") return v ? formatDate(deserializeDate(v)) : "";
        if (type === "datetime") return v ? formatDateTime(deserializeDateTime(v)) : "";
        if (type === "monetary" || (c.column.widget === "monetary" && NUMERIC.has(type))) {
            if (v === false || v === undefined) return "";
            const cur = rec[this.currencyField(c)];
            return formatMonetary(v, { currencyId: cur && (cur.id || cur) });
        }
        if (type === "float") return v === false ? "" : formatFloat(v, { digits: c.field.digits });
        if (type === "integer") return v === false ? "" : formatInteger(v);
        if (type === "html") return String(v || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
        if (v === false || v === null || v === undefined) return "";
        return typeof v === "object" ? v.display_name || "" : String(v);
    }
    // orientation: "portrait" / "landscape" (chosen in the menu); without it, landscape above 7 columns
    async exportPdf(orientation) {
        const cols = this.columns();
        if (!cols.length) {
            return this.notification.add(T.noColumns, { type: "warning" });
        }
        const list = this.list;
        const fieldsAll = list.fields || {};
        this.state.busy = true;
        try {
            const spec = {};
            for (const c of cols) {
                const type = c.field.type;
                spec[c.name] = ["many2one", "one2many", "many2many"].includes(type) ? { fields: { display_name: {} } } : {};
                if (type === "monetary" || c.column.widget === "monetary") {
                    const cf = this.currencyField(c);
                    if (fieldsAll[cf]) spec[cf] = { fields: {} };
                }
            }
            const { domain } = this.scope();
            const order = (list.orderBy || []).map((o) => `${o.name} ${o.asc ? "ASC" : "DESC"}`).join(", ");
            const res = await this.orm.webSearchRead(list.resModel, domain, {
                specification: spec,
                limit: PDF_LIMIT,
                order: order || undefined,
                context: list.context,
                count_limit: 1000000,
            });
            const records = res.records || [];
            const length = res.length || records.length;
            if (length > PDF_LIMIT) {
                this.notification.add(T.tooMany(length), { type: "warning" });
            }
            // table
            // first column: the serial of the row (م)
            const head = `<th class="o20lx-sn">${esc(T.serial)}</th>` + cols.map((c) => `<th>${esc(c.label)}</th>`).join("");
            const body = records
                .map((rec, i) => {
                    const cells = cols
                        .map((c) => {
                            const num = NUMERIC.has(c.field.type);
                            return `<td${num ? ' class="o20lx-num"' : ""}>${esc(this.format(c, rec))}</td>`;
                        })
                        .join("");
                    return `<tr${i % 2 ? ' class="o20lx-even"' : ""}><td class="o20lx-sn">${i + 1}</td>${cells}</tr>`;
                })
                .join("");
            // totals of the summed columns (sum / avg of the list)
            let foot = "";
            const sums = cols.map((c) => {
                const attrs = c.column.attrs || {};
                if (!NUMERIC.has(c.field.type) || !(attrs.sum || attrs.avg)) return null;
                const vals = records.map((r) => r[c.name]).filter((v) => typeof v === "number");
                if (!vals.length) return null;
                const total = vals.reduce((a, b) => a + b, 0);
                const value = attrs.avg ? total / vals.length : total;
                return this.format(c, { ...records[0], [c.name]: value });
            });
            if (sums.some((s) => s !== null)) {
                const cells = sums.map((s, i) => {
                    if (s !== null) return `<td class="o20lx-num">${esc(s)}</td>`;
                    return `<td>${i === 0 ? esc(T.total) : ""}</td>`;
                });
                foot = `<tr class="o20lx-total"><td class="o20lx-sn"></td>${cells.join("")}</tr>`;
            }
            const html = `<table><thead><tr>${head}</tr></thead><tbody>${body}${foot}</tbody></table>`;
            // title and subtitle
            const title = (this.env.config.getDisplayName && this.env.config.getDisplayName()) || list.resModel;
            const now = luxon.DateTime.local();
            const facets = (this.env.searchModel.facets || [])
                .map((f) => (f.values || []).join(" / "))
                .filter(Boolean)
                .join(" · ");
            const parts = [
                `${T.printed}: ${formatDateTime(now)}`,
                `${T.records}: ${Math.min(length, PDF_LIMIT)}`,
            ];
            if (facets) parts.push(`${T.filters}: ${facets}`);
            const [id] = await this.orm.create("x_odo20_list_export", [
                { x_name: title, x_subtitle: parts.join("   |   "), x_html: html, x_rtl: IS_AR },
            ]);
            const landscape = orientation ? orientation === "landscape" : cols.length > 7;
            const report = landscape ? "20_132_list_export.report_list_landscape" : "20_132_list_export.report_list_portrait";
            await this.actionService.doAction(report, {
                additionalContext: { active_ids: [id], active_id: id, active_model: "x_odo20_list_export" },
            });
        } finally {
            this.state.busy = false;
        }
    }
}

ControlPanel.components = { ...ControlPanel.components, Odo20ListExport };

// ------------------------------------------------------------------ permissions of export / import (documents lists)
// Export: shown unless the section's export permission is off (it is ticked for everybody by default).
// Import (upload buttons + "Import records"): shown only with the section's import permission (never ticked by
// default). Users without Skye permissions (e.g. the administrator) and the other lists are not restricted.
const PERM_GROUPS = {
    sale: "20_151_sales_permissions.g_sale_list_",
    si: "20_201_invoice_permissions.g_si_list_",
    pur: "20_251_purchase_permissions.g_pur_list_",
    pb: "20_276_bill_permissions.g_pb_list_",
    pay: "20_376_voucher_permissions.g_pay_list_",
};
const PERMS = { ready: false, enabled: false, importAll: false, groups: {} }; // xml id -> true / false / null (unknown group)

export function odo20ListSection(env) {
    const sm = env && env.searchModel;
    const ctx = (sm && sm.globalContext) || {};
    if (!sm) {
        return false;
    }
    if (sm.resModel === "sale.order") return "sale";
    if (sm.resModel === "purchase.order") return "pur";
    if (sm.resModel === "account.move") {
        if (["out_invoice", "out_refund"].includes(ctx.default_move_type)) return "si";
        if (["in_invoice", "in_refund"].includes(ctx.default_move_type)) return "pb";
    }
    if (sm.resModel === "account.payment" && ["inbound", "outbound"].includes(ctx.default_payment_type)) return "pay";
    return false;
}
/** "export" / "import" allowed on this screen */
export function odo20ListAllowed(env, what) {
    // import: in every screen, only the administrators and the users with the general permission 1 (20_002)
    if (what === "import" && PERMS.ready && !PERMS.importAll) {
        return false;
    }
    const sec = odo20ListSection(env);
    if (!sec || !PERMS.enabled) {
        return true;
    }
    const granted = PERMS.groups[PERM_GROUPS[sec] + what];
    return granted === undefined || granted === null ? true : granted;
}

registry.category("services").add("odo20_list_perms", {
    dependencies: ["orm"],
    start(env, { orm }) {
        PERMS.loaded = (async () => {
            const ids = [];
            for (const p of Object.values(PERM_GROUPS)) {
                ids.push(p + "export", p + "import");
            }
            const [rec, isAdmin, canImport, ...flags] = await Promise.all([
                orm.read("res.users", [user.userId], ["x_odo20_perm_enabled"]).catch(() => null),
                user.hasGroup("base.group_system").catch(() => false),
                user.hasGroup("20_002_permissions.group_data_import").catch(() => false),
                ...ids.map((x) => user.hasGroup(x).catch(() => null)),
            ]);
            PERMS.importAll = !!(isAdmin || canImport);
            PERMS.enabled = !!(rec && rec[0] && rec[0].x_odo20_perm_enabled);
            ids.forEach((x, i) => (PERMS.groups[x] = flags[i]));
            PERMS.ready = true;
            // "Import records" of the gear menu of Odoo: only with the import permission
            const cog = registry.category("cogMenu");
            if (cog.contains("import-menu")) {
                const item = cog.get("import-menu");
                const orig = item.isDisplayed;
                item.isDisplayed = (e) => {
                    const shown = orig ? orig(e) : true;
                    return shown && odo20ListAllowed(e, "import");
                };
            }
        })();
        return PERMS;
    },
});

patch(ControlPanel.prototype, {
    setup() {
        super.setup(...arguments);
        // upload buttons of the documents lists: hidden without the import permission
        onMounted(() => {
            const check = () => {
                const el = this.root && this.root();
                if (el && !odo20ListAllowed(this.env, "import")) {
                    el.classList.add("o_odo20_no_import");
                }
            };
            check();
            // the permissions are read once at start: check again when they are known
            if (!PERMS.ready && PERMS.loaded) {
                PERMS.loaded.then(check);
            }
        });
    },
    get odo20ListExport() {
        return !!(this.env.config && this.env.config.viewType === "list" && this.env.searchModel) && odo20ListAllowed(this.env, "export");
    },
});
