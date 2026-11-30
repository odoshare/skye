/** @odoo-module **/
/*
 * Skye Sales Discount: discount cell of the document lines (quotations / sales orders, invoices, and the purchase
 * orders with 20_253_purchase_discount).
 * The way of the discount (percent % or amount on the line total, one of them) comes from the settings of the section
 * (gear of the list > Settings > Discount) and the permissions of the user: x_odo20_ld_cfg of the line. The value goes
 * to x_odo20_disc_value / x_odo20_disc_mode, and Odoo's discount (%) is set from it (here at once, and again by the
 * automation rules of the module on change and on save). A line keeps the way it was typed with.
 */
import { Component, useProps } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { user } from "@web/core/user";
import { formatFloat } from "@web/views/fields/formatters";
import { parseFloat } from "@web/views/fields/parsers";
import { standardFieldProps } from "@web/views/fields/standard_field_props";

const TEXT = {
    ar: { percent: "%", fixed: "قيمة" },
    en: { percent: "%", fixed: "Amt" },
};
const tx = () => TEXT[(user.lang || "").startsWith("ar") ? "ar" : "en"];

export class Odo20LineDiscount extends Component {
    static template = "20_153_sales_discount.LineDiscount";
    props = useProps(standardFieldProps);

    setup() {
        this.text = tx();
    }
    get data() {
        return this.props.record.data;
    }
    get cfgMode() {
        return this.data.x_odo20_ld_cfg || "percent";
    }
    get mode() {
        // a line with a value keeps its own way (an Odoo discount without a way is a percent); an empty one takes the
        // way of the section
        if (this.value) {
            return this.data.x_odo20_disc_mode || "percent";
        }
        return this.cfgMode;
    }
    get base() {
        // quantity of the line: sales order line, purchase order line (20_253_purchase_discount), invoice line
        const d = this.data;
        const qty = "product_uom_qty" in d ? d.product_uom_qty : "product_qty" in d ? d.product_qty : d.quantity;
        return (qty || 0) * (this.data.price_unit || 0);
    }
    get value() {
        if (this.data.x_odo20_disc_mode) {
            return this.data.x_odo20_disc_value || 0;
        }
        return this.data[this.props.name] || 0;
    }
    get modeLabel() {
        return this.mode === "fixed" ? this.text.fixed : this.text.percent;
    }
    get inputValue() {
        return formatFloat(this.value, { digits: [16, 2] });
    }
    get readonlyText() {
        if (!this.value) {
            return "";
        }
        return this.mode === "fixed"
            ? formatFloat(this.value, { digits: [16, 2] })
            : `${formatFloat(this.value, { digits: [16, 2] })} %`;
    }
    percentOf(mode, value) {
        let pct = value;
        if (mode === "fixed") {
            pct = this.base ? (value / this.base) * 100 : 0;
        }
        return Math.max(0, Math.min(100, pct));
    }
    async apply(mode, value) {
        await this.props.record.update({
            x_odo20_disc_mode: mode,
            x_odo20_disc_value: value,
            [this.props.name]: this.percentOf(mode, value),
        });
    }
    onChange(ev) {
        let value = 0;
        try {
            value = parseFloat(ev.target.value || "0");
        } catch {
            value = 0;
        }
        this.apply(this.cfgMode, Math.max(0, value || 0));
    }
}

registry.category("fields").add("odo20_line_discount", {
    component: Odo20LineDiscount,
    supportedTypes: ["float"],
});
