/** @odoo-module **/
/*
 * Sales invoices, vendor bills, purchases and quotations (Wael 2026-12-01): a draft without lines shows one empty line ready to
 * fill (the same boxes as the other lines); more lines with «إضافة منتج» or a click on the «المنتج» column title.
 * The empty line is an untouched "manually added" line: it does not count as a change (leaving a new invoice stays
 * silent), it comes back when it is dropped or deleted, and it is removed on save when still untouched (an empty
 * invoice line is valid for Odoo, so it would be saved as a line of 0).
 */
import { useEffect } from "@odoo/owl";
import { makeContext } from "@web/core/context";
import { patch } from "@web/core/utils/patch";
import { Record } from "@web/model/relational_model/record";
import { X2ManyField } from "@web/views/fields/x2many/x2many_field";

const TYPES = new Set(["out_invoice", "in_invoice"]);
// the documents with the empty first line: model -> lines field, and when the document is a draft
const DOCS = {
    "account.move": { field: "invoice_line_ids", draft: (d) => TYPES.has(d.move_type) && d.state === "draft" },
    "purchase.order": { field: "order_line", draft: (d) => ["draft", "sent"].includes(d.state) },
    "sale.order": { field: "order_line", draft: (d) => ["draft", "sent"].includes(d.state) },
};
const pending = new WeakSet();

patch(X2ManyField.prototype, {
    setup() {
        super.setup(...arguments);
        const doc = DOCS[this.props.record.resModel];
        if (!doc || this.props.name !== doc.field) {
            return;
        }
        const ensureLine = async () => {
            await this.props.record.model.mutex.getUnlockedDef();
            const list = this.list;
            const parent = this.props.record;
            if (
                list.records.length ||
                pending.has(list) ||
                this.props.readonly ||
                !parent.isInEdition ||
                !doc.draft(parent.data)
            ) {
                return;
            }
            pending.add(list);
            const wasDirty = parent.dirty;
            try {
                const line = await list.addNewRecord({
                    context: makeContext([this.props.context]),
                    mode: "readonly",
                    position: "bottom",
                });
                line.dirty = false;
                line._odo20Placeholder = true;
                if (!wasDirty) {
                    parent.dirty = false;
                }
            } finally {
                pending.delete(list);
            }
        };
        // Owl 3 effect: re-runs whenever the list or its row count changes (first load, save, a dropped line)
        useEffect(() => {
            if (!this.list.records.length) {
                Promise.resolve().then(ensureLine);
            }
        });
    },
});

function dropPlaceholder(record) {
    const doc = DOCS[record.resModel];
    const list = doc && record.data && record.data[doc.field];
    if (list && list.records) {
        const untouched = list.records.filter((r) => r._odo20Placeholder && r.canBeAbandoned);
        if (untouched.length) {
            list._abandonRecords(untouched, { force: true });
        }
    }
}

patch(Record.prototype, {
    async save() {
        if (this.model && this.model.root === this) {
            dropPlaceholder(this);
        }
        return super.save(...arguments);
    },
    async urgentSave() {
        if (this.model && this.model.root === this) {
            dropPlaceholder(this);
        }
        return super.urgentSave(...arguments);
    },
});
