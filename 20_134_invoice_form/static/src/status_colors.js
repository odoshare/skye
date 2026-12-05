/** @odoo-module **/
// Status badges of the invoices / bills / payments in the colours of the tiles (Wael 2026-12-05): the badge gets the
// field, its value and the side (sale / purchase) so that status_colors.scss can colour it; on the other documents
// the draft state only.
import { patch } from "@web/core/utils/patch";
import { BadgeField } from "@web/views/fields/badge/badge_field";

const MODELS = ["account.move", "account.payment"];

patch(BadgeField.prototype, {
    get odo20Status() {
        const rec = this.props.record;
        if (!MODELS.includes(rec.resModel) || !["state", "status_in_payment", "payment_state"].includes(this.props.name)) {
            // quotations / sales orders: every state (Wael 2026-12-05); every other document: only the draft (yellow)
            const v = rec.data[this.props.name];
            if (rec.resModel === "sale.order" && this.props.name === "state") {
                return { value: v || "", side: "so" };
            }
            return this.props.name === "state" && v === "draft" ? { value: "draft" } : {};
        }
        const ctx = rec.context || {};
        const mt = rec.data.move_type || ctx.default_move_type || "";
        const pt = rec.data.payment_type || ctx.default_payment_type || "";
        let side = "";
        if (/^out_/.test(mt) || pt === "inbound") {
            side = "sale";
        } else if (/^in_/.test(mt) || pt === "outbound") {
            side = "purchase";
        }
        const refund = /_refund$/.test(mt);
        return { value: rec.data[this.props.name] || "", side, refund: refund ? "1" : "" };
    },
});
