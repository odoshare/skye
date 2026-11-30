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

const GROUP = "20_201_invoice_permissions.g_si_refund_direct";

function isSalesReturn(ctrl) {
    const ctx = (ctrl.props && ctrl.props.context) || {};
    return ctrl.props && ctrl.props.resModel === "account.move" && ctx.default_move_type === "out_refund";
}
let enabledPromise = null;
function permEnabled() {
    // the Skye permissions are enabled for this user (x_odo20_perm_enabled of 20_002_permissions), read once
    if (!enabledPromise) {
        enabledPromise = rpc("/web/dataset/call_kw/res.users/read", {
            model: "res.users", method: "read", args: [[user.userId], ["x_odo20_perm_enabled"]], kwargs: {},
        }).then((res) => !!(res && res[0] && res[0].x_odo20_perm_enabled)).catch(() => false);
    }
    return enabledPromise;
}
async function noDirect(ctrl) {
    if (!isSalesReturn(ctrl)) {
        return false;
    }
    return !((await permEnabled()) && (await user.hasGroup(GROUP)));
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
