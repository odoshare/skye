/** 20_134_invoice_form: Odoo 20 groups some line columns (quantity, unit price… of the sales orders) without a
 *  data-name on their header. After each render the name of the first field of the group is put on the header, so
 *  that the widths set in invoice_form.scss apply to them like to the other columns. */
import { patch } from "@web/core/utils/patch";
import { onMounted, onPatched } from "@odoo/owl";
import { ListRenderer } from "@web/views/list/list_renderer";

patch(ListRenderer.prototype, {
    setup() {
        super.setup(...arguments);
        const name = () => {
            const table = this.tableRef && this.tableRef();
            if (!table || !(this.columns || []).some((c) => c.type === "column_group")) {
                return;
            }
            const ths = [...table.querySelectorAll(":scope > thead > tr > th")];
            const offset = this.hasSelectors ? 1 : 0;
            this.columns.forEach((col, i) => {
                const th = ths[i + offset];
                if (th && col.type === "column_group" && col.fields && col.fields.length && !th.dataset.name) {
                    th.dataset.name = col.fields[0].name;
                }
            });
        };
        onMounted(name);
        onPatched(name);
    },
});
