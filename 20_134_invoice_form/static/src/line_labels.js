/** 20_134_invoice_form: titles of some line columns on every document (invoices, returns, quotations / orders,
 *  purchases), Wael 2026-12-04: «المنتج» -> «اسم المنتج», «مبلغ» (amount of the line) -> «الإجمالي». */
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { ListRenderer } from "@web/views/list/list_renderer";

const IS_AR = (user.lang || "").startsWith("ar");
const LINE_MODELS = new Set(["account.move.line", "sale.order.line", "purchase.order.line"]);
const LABELS = {
    product_id: ["اسم المنتج", "Product name"],
    product_template_id: ["اسم المنتج", "Product name"],
    price_subtotal: ["الإجمالي", "Total"],
};

patch(ListRenderer.prototype, {
    getActiveColumns() {
        const columns = super.getActiveColumns(...arguments);
        const list = this.props.list;
        if (!list || !LINE_MODELS.has(list.resModel) || !list.config || !list.config.relationField) {
            return columns;
        }
        // the product column comes first in the line: only its column takes the new title (a "variant" column with
        // the same field elsewhere keeps its own)
        let productDone = false;
        return columns.map((col) => {
            const name = col.type === "column_group" ? col.fields && col.fields[0] && col.fields[0].name : col.name;
            const label = LABELS[name];
            if (!label) {
                return col;
            }
            if (name === "product_id" || name === "product_template_id") {
                if (productDone) {
                    return col;
                }
                productDone = true;
            }
            return { ...col, label: IS_AR ? label[0] : label[1] };
        });
    },
});
