/*
 * Skye document columns (20_131_doc_columns).
 * Sales returns (customer credit notes), purchase invoices (vendor bills) and purchase returns (vendor credit notes) lists: only the optional columns of REFUND_KEPT remain (Invoice date, Due date,
 * Source document, Reference, Salesperson, Activities, Tax excluded, Tax, Total, Payment, E-invoicing, Status), shown by
 * default: REFUND_SHOWN (purchase invoices and returns: PURCHASE_SHOWN, which adds the vendor bill number "ref"). Sales invoices list: optional columns that are not needed are removed from the list and from the
 * "View" (columns) menu: accounting date, sales team, company, total in currency, amount due,
 * invoice currency, to check, EDI blocking level, EDI error message.
 * Only optional columns are removed; a field missing in the database (e.g. EDI not installed) is just skipped.
 *
 * Default columns (first opening, for every user): Invoice number, Customer, Invoice date, Salesperson,
 * Tax excluded, Tax, Total, Remaining (amount not paid: amount_residual_signed), Electronic invoicing, Status. The other optional columns start hidden and
 * remain available in the "View" menu. The storage key of the user's column choices carries a version
 * (DEFAULTS_VERSION), so every user starts once from these defaults; later choices are kept as usual.
 * Owl 3 (Odoo 20).
 */
import { patch } from "@web/core/utils/patch";
import { ListRenderer } from "@web/views/list/list_renderer";
import { user } from "@web/core/user";

const HIDDEN_COLUMNS = new Set([
    "date",
    "team_id",
    "company_id",
    "currency_id",
    "to_check",
    "review_state", // Odoo 20: "To review" (was to_check)
    "edi_blocking_level",
    "edi_error_message",
]);

// Odoo 20 names of the amounts and the status: amount_untaxed_in_currency_signed, amount_total_in_currency_signed,
// status_in_payment (the Odoo 17 names are kept too)
const AMOUNTS = [
    "amount_untaxed_signed",
    "amount_untaxed_in_currency_signed",
    "amount_tax_signed",
    "amount_total_signed",
    "amount_total_in_currency_signed",
    "amount_residual_signed",
];
const STATUS = ["edi_state", "state", "status_in_payment"];

// optional columns shown by default (the others start hidden)
const DEFAULT_SHOWN = new Set(["invoice_date", "invoice_user_id", ...AMOUNTS, ...STATUS]);
const DEFAULTS_VERSION = "odo20_defaults_1";

// Sales returns (customer credit notes): only these optional columns are kept (all the others are removed)
const REFUND_KEPT = new Set([
    "invoice_date",
    "invoice_date_due",
    "invoice_origin",
    "ref",
    "invoice_user_id",
    "activity_ids",
    ...AMOUNTS,
    "payment_state",
    "move_sent_values",
    ...STATUS,
]);
const REFUND_SHOWN = new Set(["invoice_date", "invoice_origin", "invoice_user_id", ...AMOUNTS, ...STATUS]);
const REFUND_DEFAULTS_VERSION = "odo20_refund_defaults_1";
// Purchase invoices and purchase returns: the vendor bill number (ref, "Vendor Bill No." from 20_275_bill_dashboard)
// is shown by default; Odoo's "Source Document" (origin: the purchase order) starts hidden (available in "View").
// Version 2: every user starts once from these defaults.
const PURCHASE_SHOWN = new Set([...[...REFUND_SHOWN].filter((n) => n !== "invoice_origin"), "ref"]);
const PURCHASE_DEFAULTS_VERSION = "odo20_purchase_defaults_2";

function isPurchases(env) {
    return ["in_invoice", "in_refund"].includes(env.searchModel?.globalContext?.default_move_type);
}

// sales returns, purchase invoices (vendor bills) and purchase returns: kept columns of REFUND_KEPT
function isSalesReturns(env) {
    return ["out_refund", "in_invoice", "in_refund"].includes(env.searchModel?.globalContext?.default_move_type);
}

// Quotations list (sale.order, search view with the "My Quotations" filter): kept optional columns, default ones,
// and the first column ("Number" / "عدد") titled "Quotation" / "عرض السعر"
const QUOTE_KEPT = new Set([
    "create_date", "commitment_date", "expected_date", "user_id", "activity_ids", "company_id",
    "amount_untaxed", "amount_tax", "amount_total", "tag_ids", "state", "invoice_status", "validity_date",
]);
const QUOTE_SHOWN = new Set([
    "create_date", "user_id", "activity_ids", "company_id", "amount_untaxed", "amount_tax", "amount_total",
    "state", "validity_date",
]);
const QUOTE_DEFAULTS_VERSION = "odo20_quote_defaults_1";
const QUOTE_LABEL = (user.lang || "").startsWith("ar") ? "عرض السعر" : "Quotation";

function isQuotations(env, list) {
    const sm = env.searchModel;
    return !!(
        list &&
        list.resModel === "sale.order" &&
        sm &&
        sm.searchItems &&
        !env.config?.isX2Many &&
        Object.values(sm.searchItems).some((i) => i.type === "filter" && i.name === "my_quotation")
    );
}

function isSalesInvoices(env, list) {
    const sm = env.searchModel;
    return !!(
        list &&
        list.resModel === "account.move" &&
        sm &&
        sm.globalContext &&
        ["out_invoice", "out_refund", "in_invoice", "in_refund"].includes(sm.globalContext.default_move_type) &&
        !env.config?.isX2Many
    );
}

patch(ListRenderer.prototype, {
    processAllColumn(allColumns, list) {
        const columns = super.processAllColumn(...arguments);
        if (isQuotations(this.env, list)) {
            return columns
                .filter((col) => !(col.type === "field" && col.optional && !QUOTE_KEPT.has(col.name)))
                .map((col) => {
                    if (col.type !== "field") return col;
                    if (col.name === "name") return { ...col, label: QUOTE_LABEL };
                    return col.optional ? { ...col, optional: QUOTE_SHOWN.has(col.name) ? "show" : "hide" } : col;
                });
        }
        if (!isSalesInvoices(this.env, list)) {
            return columns;
        }
        const refund = isSalesReturns(this.env);
        const shown = isPurchases(this.env) ? PURCHASE_SHOWN : refund ? REFUND_SHOWN : DEFAULT_SHOWN;
        return columns
            .filter((col) => {
                if (!(col.type === "field" && col.optional)) return true;
                return refund ? REFUND_KEPT.has(col.name) : !HIDDEN_COLUMNS.has(col.name);
            })
            .map((col) =>
                col.type === "field" && col.optional
                    ? { ...col, optional: shown.has(col.name) ? "show" : "hide" }
                    : col
            );
    },
    // Odoo 20: the key of the saved column choices is made by createViewKey (was createKeyOptionalFields)
    createViewKey() {
        const key = super.createViewKey(...arguments);
        if (this.props.nestedKeyOptionalFieldsData) {
            return key;
        }
        if (isQuotations(this.env, this.props.list)) {
            return `${key},${QUOTE_DEFAULTS_VERSION}`;
        }
        if (!isSalesInvoices(this.env, this.props.list)) {
            return key;
        }
        const version = isPurchases(this.env)
            ? PURCHASE_DEFAULTS_VERSION
            : isSalesReturns(this.env)
            ? REFUND_DEFAULTS_VERSION
            : DEFAULTS_VERSION;
        return `${key},${version}`;
    },
});
