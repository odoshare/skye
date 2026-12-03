/** 20_177_pos_cash_customer: every new order of the register starts with the cash customer ("عميل نقدي", the partner
 *  ticked "Cash customer of the point of sale"); the cashier can change it. The customer is read once at start. */
import { patch } from "@web/core/utils/patch";
import { PosStore } from "@point_of_sale/app/services/pos_store";

patch(PosStore.prototype, {
    async afterProcessServerData() {
        try {
            const partners = await this.data.searchRead("res.partner", [["x_odo20_cash_customer", "=", true]], [], { limit: 1 });
            this.odo20CashCustomer = (partners && partners[0]) || null;
        } catch (error) {
            this.odo20CashCustomer = null;
            console.error("20_177_pos_cash_customer: the cash customer was not read", error);
        }
        const result = await super.afterProcessServerData(...arguments);
        // the order already open when the register starts (created before the customer was read)
        const order = this.getOrder && this.getOrder();
        if (this.odo20CashCustomer && order && !order.partner_id && !order.lines?.length && !order.finalized) {
            order.setPartner(this.odo20CashCustomer);
        }
        return result;
    },
    getDefaultPartnerId() {
        return this.odo20CashCustomer || super.getDefaultPartnerId(...arguments);
    },
});
