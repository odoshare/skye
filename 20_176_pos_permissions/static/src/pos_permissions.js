/** 20_176_pos_permissions: the register screen follows the user's permissions (tab "Point of Sale" of the user).
 *  The flags are read once at start (user.hasGroup on the hidden groups) and combined with Odoo's own access rights:
 *  discount (1004), returns (1005: refund button, negative quantities), price (1006), cash in / out (1007),
 *  delete / cancel an order (1008), open the register (1002), close the session (1003).
 *  The server refuses the same operations (data/rules.xml).
 *  Send the receipt (1013): hidden from everyone, administrators included, unless 1013 is ticked on the user himself
 *  (the administrators get every permission group, so the tick itself is read, not the group). */
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { PosAccessRightPlugin } from "@point_of_sale/app/plugins/access_right_plugin";
import { TicketScreen } from "@point_of_sale/app/screens/ticket_screen/ticket_screen";
import { PosStore } from "@point_of_sale/app/services/pos_store";
import { rpc } from "@web/core/network/rpc";
import { AlertDialog } from "@web/core/confirmation_dialog/confirmation_dialog";

const CODES = ['pos_open_session', 'pos_close_session', 'pos_discount', 'pos_refund', 'pos_price', 'pos_cash_move', 'pos_order_delete'];
const MSG = {
    ar: "ليس لديك صلاحية المرتجعات (رقم 1005).",
    en: "You do not have the permission for returns (No. 1005).",
};

patch(PosAccessRightPlugin.prototype, {
    setup() {
        this.odo20Perm = Object.fromEntries(CODES.map((c) => [c, true]));
        super.setup(...arguments);
    },
    async checkAccessRight() {
        await super.checkAccessRight(...arguments);
        try {
            for (const code of CODES) {
                this.odo20Perm[code] = await user.hasGroup(`20_176_pos_permissions.g_${code}`);
            }
        } catch (error) {
            console.error("20_176_pos_permissions: permissions not read", error);
        }
        this.odo20Perm.pos_send_receipt = false;
        try {
            const [me] = await rpc("/web/dataset/call_kw/res.users/read", {
                model: "res.users", method: "read", args: [[user.userId], ["x_odo20_perm_ids"]], kwargs: {},
            });
            const ids = (me && me.x_odo20_perm_ids) || [];
            if (ids.length) {
                const n = await rpc("/web/dataset/call_kw/x_odo20_perm/search_count", {
                    model: "x_odo20_perm", method: "search_count",
                    args: [[["id", "in", ids], ["x_code", "=", "pos_send_receipt"]]], kwargs: {},
                });
                this.odo20Perm.pos_send_receipt = n > 0;
            }
        } catch (error) {
            console.error("20_176_pos_permissions: permission 1013 not read", error);
        }
    },
    get disableLinediscount() {
        return super.disableLinediscount || !this.odo20Perm.pos_discount;
    },
    get canApplyDiscount() {
        return super.canApplyDiscount && this.odo20Perm.pos_discount;
    },
    get disablePriceButton() {
        return super.disablePriceButton || !this.odo20Perm.pos_price;
    },
    get canSwitchSign() {
        return super.canSwitchSign && this.odo20Perm.pos_refund;
    },
    get canNegateQuantity() {
        return super.canNegateQuantity && this.odo20Perm.pos_refund;
    },
    get canCashMove() {
        return super.canCashMove && this.odo20Perm.pos_cash_move;
    },
    get canCancelOrder() {
        return super.canCancelOrder && this.odo20Perm.pos_order_delete;
    },
    get canDeleteOrder() {
        return super.canDeleteOrder && this.odo20Perm.pos_order_delete;
    },
    get canOpenRegister() {
        return super.canOpenRegister && this.odo20Perm.pos_open_session;
    },
    get canCloseSession() {
        return super.canCloseSession && this.odo20Perm.pos_close_session;
    },
});

patch(TicketScreen.prototype, {
    async onDoRefund() {
        if (!this.pos.accessRight.odo20Perm.pos_refund) {
            const ar = (user.lang || "").startsWith("ar");
            this.dialog.add(AlertDialog, { body: ar ? MSG.ar : MSG.en });
            return;
        }
        return super.onDoRefund(...arguments);
    },
});

patch(PosStore.prototype, {
    get canSendReceipt() {
        return super.canSendReceipt && !!this.accessRight?.odo20Perm?.pos_send_receipt;
    },
});
