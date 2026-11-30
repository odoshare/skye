/** @odoo-module **/
/*
 * Customer / vendor screen, «الحسابات البنكية»: one empty row (country, bank, account number, IBAN) is always
 * shown when the partner has no bank account; «إضافة حساب بنكي آخر» adds more.
 * The row is a "manually added, untouched" line: Odoo drops it on save when the account number is empty, and
 * when it gets dropped (clicked then left empty, on save, or deleted with the bin: that "clears" the first line) it
 * comes back. Adding it does not mark the screen as changed.
 */
import { useEffect } from "@odoo/owl";
import { makeContext } from "@web/core/context";
import { patch } from "@web/core/utils/patch";
import { X2ManyField } from "@web/views/fields/x2many/x2many_field";

// one add at a time per list (the screen can hold more than one bank_ids widget on the same list)
const pending = new WeakSet();

patch(X2ManyField.prototype, {
    setup() {
        super.setup(...arguments);
        if (this.props.record.resModel !== "res.partner" || this.props.name !== "bank_ids") {
            return;
        }
        const ensureRow = async () => {
            // wait for pending onchanges / adds, then look at the current list again
            await this.props.record.model.mutex.getUnlockedDef();
            const list = this.list;
            const parent = this.props.record;
            // no empty line for a user who may not add a bank account here (permission 614 / 713)
            if (list.records.length || pending.has(list) || this.props.readonly || !parent.isInEdition || parent.data.x_odo20_bank_add === false) {
                return;
            }
            pending.add(list);
            const wasDirty = parent.dirty;
            try {
                const row = await list.addNewRecord({ context: makeContext([this.props.context]), mode: "readonly", position: "bottom" });
                // untouched: Odoo drops it on save if the account number stays empty (as in addNewRecordAtIndex)
                row.dirty = false;
                if (!wasDirty) {
                    parent.dirty = false;
                }
            } finally {
                pending.delete(list);
            }
        };
        // Owl 3 effect: re-runs whenever the list or its row count changes (first load, save, a dropped row)
        useEffect(() => {
            const count = this.list.records.length;
            if (!count) {
                Promise.resolve().then(ensureRow);
            }
        });
    },
});
