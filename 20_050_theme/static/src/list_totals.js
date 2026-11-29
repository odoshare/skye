/*
 * Skye theme (20_050_theme): totals row of the lists in full width.
 * Odoo 20 makes the cells of the totals row (tfoot) only up to the last column with a total, so the columns after it
 * (Status, Activities...) had no cell and the coloured row stopped there. For the totals row (no group), the cells now
 * go on to the last column (empty). Patched in the code of the list renderer, so it also reaches the lists that use
 * their own copy of the template (invoices / bills: account.FileUploadListRenderer, quotations: sale.SaleListRenderer,
 * purchase.ListRenderer, stock.StockListRenderer...). Group rows are unchanged.
 */
import { patch } from "@web/core/utils/patch";
import { ListRenderer } from "@web/views/list/list_renderer";

patch(ListRenderer.prototype, {
    getAggregateColumns(group) {
        if (!group) {
            const first = this.getFirstAggregateIndex();
            if (first > -1) {
                return this.columns.slice(first);
            }
        }
        return super.getAggregateColumns(...arguments);
    },
});
