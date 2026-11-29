/** @odoo-module **/
/*
 * Empty documents are never saved: a new invoice / credit note / bill / journal entry, quotation / sales order,
 * request for quotation / purchase order or voucher (payment) in which nothing was entered is dropped, whatever the
 * way out: leaving it (list button, breadcrumb, a tile, another menu), closing or reloading the browser, a button
 * that saves first (print, preview, More Actions...) or "Save". On "Save" a message says why nothing happened.
 * "Empty": no customer / vendor and no line with a product, a description or a price (payments: no partner and no
 * amount). Other screens keep Odoo's behaviour.
 */
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
import { Record } from "@web/model/relational_model/record";
import { FormController } from "@web/views/form/form_controller";

const LINES = {
    "account.move": ["invoice_line_ids", "line_ids"],
    "sale.order": ["order_line"],
    "purchase.order": ["order_line"],
};

function filledLine(line) {
    const d = line.data || {};
    return !!(
        d.product_id ||
        d.product_template_id ||
        (d.name && String(d.name).trim()) ||
        d.price_unit ||
        d.debit ||
        d.credit ||
        d.account_id && (d.debit || d.credit)
    );
}

/** the record is a new document of a known kind with nothing entered */
export function isEmptyNewDocument(record) {
    if (!record || !record.isNew || !record.resModel) {
        return false;
    }
    const d = record.data || {};
    if (record.resModel === "account.payment") {
        return !d.partner_id && !d.amount;
    }
    const lineFields = LINES[record.resModel];
    if (!lineFields) {
        return false;
    }
    if (d.partner_id) {
        return false;
    }
    for (const f of lineFields) {
        const list = d[f];
        if (list && list.records && list.records.some(filledLine)) {
            return false;
        }
    }
    return true;
}

const MSG = () =>
    (user.lang || "").startsWith("ar")
        ? "المستند فارغ، فلن يُحفظ. أدخل العميل أو المورد أو بنداً أولاً."
        : "The document is empty, so it is not saved. Enter the partner or a line first.";

// a new empty document is never written (every caller: Save, autosave on leave, buttons that save first...)
patch(Record.prototype, {
    async save(options) {
        if (this.model && this.model.root === this && isEmptyNewDocument(this)) {
            if (!this.model._urgentSave && this.model.notification) {
                this.model.notification.add(MSG(), { type: "warning" });
            }
            return false;
        }
        return super.save(...arguments);
    },
    async urgentSave() {
        if (this.model && this.model.root === this && isEmptyNewDocument(this)) {
            return true;
        }
        return super.urgentSave(...arguments);
    },
});

// leaving an empty new document: dropped (no save, no "unsaved changes" question)
patch(FormController.prototype, {
    async beforeLeave(options) {
        const root = this.model && this.model.root;
        if (isEmptyNewDocument(root)) {
            await root.discard();
            return true;
        }
        return super.beforeLeave(...arguments);
    },
    async beforeUnload(ev) {
        if (isEmptyNewDocument(this.model && this.model.root)) {
            return;
        }
        return super.beforeUnload(...arguments);
    },
});
