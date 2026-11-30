/** @odoo-module **/
/*
 * New customer / vendor: "Individual" or "Company" at the start, per user (permission 611 for the customers screen, 710
 * for the vendors screen: "starts as Company"; without it "Individual"). The choice is given to Odoo as a default in
 * the context before the new record is loaded, so it is an initial value (a new record left untouched is still dropped
 * without a message, 20_129_global_rules).
 */
import { rpc } from "@web/core/network/rpc";
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
import { RelationalModel } from "@web/model/relational_model/relational_model";

let codesPromise = null;
function kindCodes() {
    if (!codesPromise) {
        codesPromise = rpc("/web/dataset/call_kw/res.users/read", {
            model: "res.users", method: "read", args: [[user.userId], ["x_odo20_partner_kind_defaults"]], kwargs: {},
        }).then((res) => String((res && res[0] && res[0].x_odo20_partner_kind_defaults) || "").split(",")).catch(() => []);
    }
    return codesPromise;
}

patch(RelationalModel.prototype, {
    async _loadNewRecord(config, params = {}) {
        const ctx = config.context || {};
        if (config.resModel === "res.partner" && !ctx.default_x_odo20_partner_kind && !ctx.default_parent_id) {
            const mode = ctx.res_partner_search_mode || (ctx.default_supplier_rank ? "supplier" : "customer");
            const codes = await kindCodes();
            const company = codes.includes(mode === "supplier" ? "vend_kind_company" : "cust_kind_company");
            config = { ...config, context: { ...ctx, default_x_odo20_partner_kind: company ? "company" : "person" } };
        }
        return super._loadNewRecord(config, params);
    },
});
