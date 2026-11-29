/** 20_176_pos_permissions: the register screen follows the user's permissions (tab "Point of Sale" of the user).
 *  The flags are read once at start (user.hasGroup on the hidden groups) and combined with Odoo's own access rights:
 *  discount (1004), returns (1005: refund button, negative quantities), price (1006), cash in / out (1007),
 *  delete / cancel an order (1008), open the register (1002), close the session (1003).
 *  The server refuses the same operations (data/rules.xml). */
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { PosAccessRightPlugin } from "@point_of_sale/app/plugins/access_right_plugin";
import { TicketScreen } from "@point_of_sale/app/screens/ticket_screen/ticket_screen";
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
