/** @odoo-module **/
/*
 * ZATCA: a sales return is made from its sales invoice ("Credit Note" button of the invoice). Without the permission 325
 * (create a sales return directly) the "New" button is not shown in the sales returns (list, cards, form). The server
 * refuses a direct return anyway (rule "create" of this module).
 */
import { onWillStart } from "@odoo/owl";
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
async function noDirect(ctrl) {
    if (!isSalesReturn(ctrl) || user.isSystem) {
        return false;
    }
    return !(await user.hasGroup(GROUP));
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
