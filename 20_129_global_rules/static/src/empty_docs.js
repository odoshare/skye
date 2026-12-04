/** @odoo-module **/
/*
 * Leaving a document (invoice / credit note / bill / receipt, journal entry, quotation / sales order, request for
 * quotation / purchase order, voucher), whatever the way out: list button, breadcrumb, a tile, another menu, the pager.
 *
 * - A NEW document that is not complete is never saved and nothing is asked: it is dropped when leaving, and "Save"
 *   (or a button that saves first: print, confirm...) only shows a message.
 *   Complete = invoices, returns, orders: the customer / vendor AND a line with a product; vouchers: the partner AND an
 *   amount; journal entries: a line with an account and an amount; customers / vendors (res.partner): the name.
 * - A complete new document, or a saved document with changes: the dialog «مستند غير محفوظ» asks
 *   Save / Discard / Back (stay on the document).
 * - Closing or reloading the browser: an incomplete new document is dropped; otherwise the browser asks before
 *   leaving (nothing is saved without asking).
 * Every other screen (product, warehouse...): a NEW record in which nothing was entered (its values are still
 * the initial ones, even if a field was clicked or emptied), or whose main field (its required name) is still empty
 * (Wael 2026-12-05), is dropped when leaving, without any message; once the name is entered, Odoo's behaviour
 * (saved when leaving).
 */
import { Dialog } from "@web/core/dialog/dialog";
import { ConfirmationDialog } from "@web/core/confirmation_dialog/confirmation_dialog";
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
import { Record } from "@web/model/relational_model/record";
import { FormController } from "@web/views/form/form_controller";

const LINES = {
    "account.move": ["invoice_line_ids", "line_ids"],
    "sale.order": ["order_line"],
    "purchase.order": ["order_line"],
};

const TEXT = {
    ar: {
        notSaved: "المستند غير مكتمل، ولن يُحفظ. اختر العميل أو المورد، وأضف بنداً يحتوي على منتج.",
        notSavedPay: "السند غير مكتمل، ولن يُحفظ. اختر الجهة وأدخل المبلغ.",
        notSavedEntry: "القيد غير مكتمل، ولن يُحفظ. أدخل بنداً يحتوي على حساب ومبلغ.",
        notSavedPartner: "لا يمكن الحفظ دون إدخال الاسم. يرجى إدخال الاسم أولاً.",
        title: "مستند غير محفوظ",
        body: "توجد تعديلات على المستند لم تُحفظ بعد. ماذا تريد أن تفعل؟",
        save: "حفظ",
        discard: "تجاهل",
        back: "عودة",
    },
    en: {
        notSaved: "The document is not complete, so it is not saved. Choose the customer / vendor and a line with a product.",
        notSavedPay: "The voucher is not complete, so it is not saved. Choose the partner and enter the amount.",
        notSavedEntry: "The entry is not complete, so it is not saved. Enter a line with an account and an amount.",
        notSavedPartner: "It is not saved without the name. Enter the name first.",
        title: "Unsaved document",
        body: "The document has changes that are not saved. What do you want to do?",
        save: "Save",
        discard: "Discard",
        back: "Back",
    },
};
const tx = () => TEXT[(user.lang || "").startsWith("ar") ? "ar" : "en"];

/** the record is a document handled here (invoice, order, voucher, journal entry) */
export function isDocument(record) {
    return !!(
        record &&
        record.resModel &&
        (record.resModel === "account.payment" || record.resModel === "res.partner" || LINES[record.resModel])
    );
}

function kindOf(record) {
    if (record.resModel === "account.payment") {
        return "payment";
    }
    if (record.resModel === "res.partner") {
        return "partner";
    }
    if (record.resModel === "account.move" && (record.data || {}).move_type === "entry") {
        return "entry";
    }
    return "doc";
}

/** the document has what it needs to be saved */
export function isCompleteDocument(record) {
    const d = record.data || {};
    const kind = kindOf(record);
    if (kind === "payment") {
        return !!(d.partner_id && d.amount);
    }
    if (kind === "partner") {
        return !!String(d.name || "").trim();
    }
    const lines = [];
    for (const f of LINES[record.resModel] || []) {
        const list = d[f];
        if (list && list.records) {
            lines.push(...list.records);
        }
    }
    if (kind === "entry") {
        return lines.some((l) => (l.data || {}).account_id && ((l.data || {}).debit || (l.data || {}).credit));
    }
    const hasProduct = lines.some((l) => (l.data || {}).product_id || (l.data || {}).product_template_id);
    return !!(d.partner_id && hasProduct);
}

function isEmptyValue(v) {
    return v === false || v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length);
}
/** a new record (any model) in which nothing was entered: its values are still the initial ones */
export function isUntouchedNewRecord(record) {
    if (!record || !record.isNew || record.resModel === "res.config.settings") {
        return false;
    }
    const initial = record._values || {};
    const fields = new Set([...(record._userChangedFields || []), ...Object.keys(record._changes || {})]);
    for (const f of fields) {
        const v = (record.data || {})[f];
        if (v && typeof v === "object" && "records" in v) {
            // untouched placeholder lines (e.g. the empty bank row) do not count
            if (v.records.some((r) => !r.canBeAbandoned)) {
                return false;
            }
            continue;
        }
        const i = initial[f];
        if (isEmptyValue(v) && isEmptyValue(i)) {
            continue;
        }
        let same = v === i;
        if (!same) {
            try {
                same = JSON.stringify(v) === JSON.stringify(i);
            } catch {
                same = false;
            }
        }
        if (!same) {
            return false;
        }
    }
    return true;
}

/** a new record (other screens) whose main field, its required name, is empty: dropped when leaving, nothing asked */
export function isNamelessNewRecord(record) {
    if (!record || !record.isNew || record.resModel === "res.config.settings" || isDocument(record)) {
        return false;
    }
    if (!(record.fields || {}).name || !(record.activeFields || {}).name) {
        return false;
    }
    let required = false;
    try {
        required = record._isRequired("name");
    } catch {
        required = !!record.fields.name.required;
    }
    const v = (record.data || {}).name;
    return required && !String(Array.isArray(v) ? v[1] || "" : v || "").trim();
}

/** a new document that is not complete: never saved, dropped when leaving */
export function isIncompleteNewDocument(record) {
    return !!(record && record.isNew && isDocument(record) && !isCompleteDocument(record));
}
// name kept for other modules that import it
export const isEmptyNewDocument = isIncompleteNewDocument;

function notSavedMessage(record) {
    const t = tx();
    const kind = kindOf(record);
    if (kind === "partner") {
        return t.notSavedPartner;
    }
    return kind === "payment" ? t.notSavedPay : kind === "entry" ? t.notSavedEntry : t.notSaved;
}

// an incomplete new document is never written (every caller: Save, buttons that save first...)
patch(Record.prototype, {
    async save(options) {
        if (this.model && this.model.root === this && isIncompleteNewDocument(this)) {
            if (!this.model._urgentSave && this.model.notification) {
                this.model.notification.add(notSavedMessage(this), { type: "warning" });
            }
            return false;
        }
        return super.save(...arguments);
    },
    async urgentSave() {
        if (this.model && this.model.root === this && isIncompleteNewDocument(this)) {
            return true;
        }
        return super.urgentSave(...arguments);
    },
});

/** the dialog «مستند غير محفوظ»: Save / Discard / Back */
export class Odo20LeaveDialog extends ConfirmationDialog {
    static template = "20_129_global_rules.LeaveDialog";
    static components = { Dialog };
    setup() {
        super.setup();
        this.text = tx();
    }
}

patch(FormController.prototype, {
    async beforeLeave(options = {}) {
        const root = this.model && this.model.root;
        if (options.forceLeave || this.skipSaveOnLeave) {
            return super.beforeLeave(...arguments);
        }
        // any screen: a new record in which nothing was entered, or without its name, is dropped, no message
        if (isUntouchedNewRecord(root) || isNamelessNewRecord(root)) {
            await root.discard();
            return true;
        }
        if (!isDocument(root)) {
            return super.beforeLeave(...arguments);
        }
        // incomplete new document: dropped, nothing asked
        if (isIncompleteNewDocument(root)) {
            await root.discard();
            return true;
        }
        if (!(await root.isDirty())) {
            return true;
        }
        // complete new document or saved document with changes: ask
        return new Promise((resolve) => {
            let done = false;
            const finish = (value) => {
                if (!done) {
                    done = true;
                    resolve(value);
                }
            };
            const t = tx();
            this.dialogService.add(
                Odo20LeaveDialog,
                {
                    title: t.title,
                    body: t.body,
                    confirmLabel: t.save,
                    cancelLabel: t.discard,
                    confirm: async () => {
                        const saved = await this.save({
                            reload: false,
                            onError: (error, opts) => this.onSaveError(error, opts, true),
                        });
                        finish(!!saved);
                    },
                    cancel: async () => {
                        await root.discard();
                        finish(true);
                    },
                    dismiss: () => finish(false),
                },
                { onClose: () => finish(false) }
            );
        });
    },
    beforeUnload(ev) {
        const root = this.model && this.model.root;
        if (isUntouchedNewRecord(root) || isNamelessNewRecord(root)) {
            return;
        }
        if (!isDocument(root)) {
            return super.beforeUnload(...arguments);
        }
        if (isIncompleteNewDocument(root)) {
            return;
        }
        // synchronous: the browser only waits for the handler itself
        if (root.dirty || root.isNew) {
            // the browser asks before leaving: nothing is saved without asking
            ev.preventDefault();
            ev.returnValue = "Unsaved changes";
        }
    },
});
