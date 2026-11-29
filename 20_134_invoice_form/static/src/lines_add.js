/** @odoo-module **/
/*
 * Invoice lines (invoice_line_ids) and quotation / order lines (order_line): the titles of the "Product" and "Description" columns work exactly as
 * "Add a product" (a new product line), so a line can be added from three places. Only while lines can be added
 * (draft invoice); the other lists keep Odoo's behaviour (sorting by the column).
 * Odoo 20: the add buttons of the list are "controls" (was "creates"), tableRef is a signal (this.tableRef()).
 */
import { patch } from "@web/core/utils/patch";
import { ListRenderer } from "@web/views/list/list_renderer";

const ADD_COLUMNS = ["product_id", "product_template_id", "name"];
const LINE_MODELS = ["account.move.line", "sale.order.line"];

patch(ListRenderer.prototype, {
    odo20IsInvoiceLines() {
        const el = this.tableRef && this.tableRef();
        return !!(el && el.closest(".o_field_widget:is([name='invoice_line_ids'], [name='order_line'])"));
    },
    odo20AddsFromColumn(column) {
        return (
            column &&
            column.type === "field" &&
            ADD_COLUMNS.includes(column.name) &&
            LINE_MODELS.includes(this.props.list.resModel) &&
            this.displayRowCreates &&
            this.controls &&
            this.controls.some((c) => c.type === "create") &&
            this.odo20IsInvoiceLines()
        );
    },
    onClickSortColumn(column) {
        if (this.odo20AddsFromColumn(column)) {
            if (this.preventReorder) {
                this.preventReorder = false;
                return;
            }
            const { context } = this.controls.find((c) => c.type === "create");
            return this.add({ context });
        }
        return super.onClickSortColumn(...arguments);
    },
});
