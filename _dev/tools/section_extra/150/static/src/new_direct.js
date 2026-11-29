/** @odoo-module **/
// "New" opens a quotation at once: no choice between "New Quotation" and the quotation templates
// (sale_management shows a menu when templates exist). A template can still be chosen in the quotation.
import { patch } from "@web/core/utils/patch";
import { SaleTemplateDropdown } from "@sale_management/views/components/template_dropdown";

patch(SaleTemplateDropdown.prototype, {
    async onWillStart() {
        await super.onWillStart(...arguments);
        this.state.quotationTemplates = [];
    },
});
