/** @odoo-module **/
// Status bar of the invoices / bills / returns (Wael 2026-12-05): after Draft and Posted, the payment steps
// «مسدد جزئيًا» and «مسدد» (from payment_state), the current one highlighted; «مرتجع» shown only when the document was
// reversed. The steps are display only (the state status bar is not clickable). The root gets the side (sale /
// purchase) and refund flag so that status_colors.scss colours the current step like the badges of the lists.
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
import { StatusBarField } from "@web/views/fields/statusbar/statusbar_field";

const INVOICE_TYPES = ["out_invoice", "out_refund", "in_invoice", "in_refund"];
const TEXT = {
    ar: { partial: "مسدد جزئيًا", paid: "مسدد", reversed: "مرتجع" },
    en: { partial: "Partially Paid", paid: "Paid", reversed: "Reversed" },
};

function isInvoiceState(field) {
    const rec = field.props.record;
    return rec.resModel === "account.move" && field.props.name === "state" && INVOICE_TYPES.includes(rec.data.move_type);
}

patch(StatusBarField.prototype, {
    get odo20Side() {
        if (!isInvoiceState(this)) {
            return {};
        }
        const mt = this.props.record.data.move_type;
        return { side: mt.startsWith("out_") ? "sale" : "purchase", refund: mt.endsWith("_refund") ? "1" : "" };
    },
    getAllItems() {
        const items = super.getAllItems(...arguments);
        if (!isInvoiceState(this)) {
            return items;
        }
        const t = TEXT[(user.lang || "").startsWith("ar") ? "ar" : "en"];
        const data = this.props.record.data;
        const ps = data.payment_state;
        let current = null;
        if (data.state === "posted") {
            if (ps === "partial") {
                current = "partial";
            } else if (ps === "paid" || ps === "in_payment") {
                current = "paid";
            } else if (ps === "reversed") {
                current = "reversed";
            }
        }
        if (current) {
            for (const item of items) {
                item.isSelected = false;
            }
        }
        const extra = [
            { value: "partial", label: t.partial, isFolded: false, isSelected: current === "partial" },
            { value: "paid", label: t.paid, isFolded: false, isSelected: current === "paid" },
        ];
        if (current === "reversed") {
            extra.push({ value: "reversed", label: t.reversed, isFolded: false, isSelected: true });
        }
        // cancelled stays last
        const cancelIdx = items.findIndex((i) => i.value === "cancel");
        if (cancelIdx >= 0) {
            items.splice(cancelIdx, 0, ...extra);
            return items;
        }
        return [...items, ...extra];
    },
    async selectItem(item) {
        if (isInvoiceState(this) && ["partial", "paid", "reversed"].includes(item.value)) {
            return;
        }
        return super.selectItem(...arguments);
    },
});
