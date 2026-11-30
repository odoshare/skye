/** @odoo-module **/
/*
 * ZATCA: a sales return is made from its sales invoice ("Credit Note" button of the invoice). The "New" button of the
 * sales returns (list, cards, form) is shown only to a user with the Skye permissions enabled AND the permission 325
 * (create a sales return directly) — so not to the admin nor to the users without the Skye permissions enabled (they
 * get every permission). The server refuses a direct return anyway (rule "create" of this module).
 */
import { onWillStart } from "@odoo/owl";
import { rpc } from "@web/core/network/rpc";
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
import { FormController } from "@web/views/form/form_controller";
import { KanbanController } from "@web/views/kanban/kanban_controller";
import { ListController } from "@web/views/list/list_controller";


function isSalesReturn(ctrl) {
    const ctx = (ctrl.props && ctrl.props.context) || {};
    return ctrl.props && ctrl.props.resModel === "account.move" && ctx.default_move_type === "out_refund";
}
let strictPromise = null;
function strictCodes() {
    // strict permissions the user may use (x_odo20_si_strict: the Skye permissions enabled and ticked), read once
    if (!strictPromise) {
        strictPromise = rpc("/web/dataset/call_kw/res.users/read", {
            model: "res.users", method: "read", args: [[user.userId], ["x_odo20_si_strict"]], kwargs: {},
        }).then((res) => String((res && res[0] && res[0].x_odo20_si_strict) || "").split(",")).catch(() => []);
    }
    return strictPromise;
}
async function noDirect(ctrl) {
    if (!isSalesReturn(ctrl)) {
        return false;
    }
    return !(await strictCodes()).includes("si_refund_direct");
}

patch(ListController.prototype, {
    setup() {
        super.setup(...arguments);
        onWillStart(async () => {
            if (await noDirect(this)) {
                this.activeActions = { ...this.activeActions, create: false };
            }
        });
    },
});
patch(FormController.prototype, {
    setup() {
        super.setup(...arguments);
        onWillStart(async () => {
            if (await noDirect(this)) {
                this.canCreate = false;
            }
        });
    },
});
patch(KanbanController.prototype, {
    setup() {
        super.setup(...arguments);
        this.odo20NoDirectReturn = false;
        onWillStart(async () => {
            this.odo20NoDirectReturn = await noDirect(this);
        });
    },
    get canCreate() {
        return this.odo20NoDirectReturn ? false : super.canCreate;
    },
});
