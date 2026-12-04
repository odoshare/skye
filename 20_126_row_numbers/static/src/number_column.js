/** 20_126_row_numbers: the document number column of the lists (field "name", called "Number" / «عدد» by Odoo)
 *  is named by the kind of document of the screen and comes first, right after the row number «م»
 *  (Wael 2026-12-04). The same names are used by the list export (20_132), which reads these columns. */
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { ListRenderer } from "@web/views/list/list_renderer";

const IS_AR = (user.lang || "").startsWith("ar");
const LABELS = {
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
};
const MODELS = new Set(["account.move", "account.payment", "sale.order", "purchase.order", "stock.picking", "pos.order"]);

export function odo20NumberLabel(list) {
    const ctx = list.context || {};
    let key = list.resModel;
    if (key === "account.move") {
        key = ctx.default_move_type || "entry";
    } else if (key === "account.payment") {
        key = ctx.default_payment_type || "payment";
    }
    const label = LABELS[key] || ["الرقم", "Number"];
    return IS_AR ? label[0] : label[1];
}

patch(ListRenderer.prototype, {
    getActiveColumns() {
        const columns = super.getActiveColumns(...arguments);
        const list = this.props.list;
        if (!list || !MODELS.has(list.resModel)) {
            return columns;
        }
        const index = columns.findIndex((c) => c.type === "field" && c.name === "name");
        if (index < 0) {
            return columns;
        }
        const number = { ...columns[index], label: odo20NumberLabel(list) };
        const rest = columns.filter((c, i) => i !== index);
        // after a handle (drag) column, if any
        const at = rest.length && rest[0].widget === "handle" ? 1 : 0;
        rest.splice(at, 0, number);
        return rest;
    },
});
