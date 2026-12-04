/** 20_150_sales_dashboard: the "Show" menu of the lines of the quotations / sales orders (optional columns) without
 *  Product Variant, Lead Time, Margin, Margin (%) and the Tax excl. / Tax incl. amounts (Wael 2026-12-04); these
 *  columns stay hidden even if a user had shown them before. */
import { patch } from "@web/core/utils/patch";
import { ListRenderer } from "@web/views/list/list_renderer";

const HIDDEN = new Set(["product_id", "customer_lead", "margin", "margin_percent", "price_subtotal", "price_total"]);
const isOrderLines = (renderer) => renderer.props.list && renderer.props.list.resModel === "sale.order.line";

patch(ListRenderer.prototype, {
    get optionalFieldGroups() {
        const groups = super.optionalFieldGroups;
        if (!isOrderLines(this)) {
            return groups;
        }
        return groups
            .map((g) => ({ ...g, optionalFields: g.optionalFields.filter((f) => !HIDDEN.has(f.name)) }))
            .filter((g) => g.optionalFields.length);
    },
    computeOptionalActiveFields() {
        const active = super.computeOptionalActiveFields(...arguments);
        if (isOrderLines(this)) {
            for (const name of HIDDEN) {
                if (name in active) {
                    active[name] = false;
                }
            }
        }
        return active;
    },
});
