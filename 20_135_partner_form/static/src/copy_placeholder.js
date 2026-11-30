/** @odoo-module **/
/*
 * Bank lines of the customer / vendor screen: the "copy" char widget (CopyClipboardChar) keeps only its own props, so
 * the placeholder of the view is lost; it is given here, so «رقم الحساب» / «الآيبان» show inside the empty boxes while
 * typing too. And those icons (and the one of the name) are always shown, greyed out while the box is empty.
 */
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
import { CopyClipboardButtonField, CopyClipboardCharField } from "@web/views/fields/copy_clipboard/copy_clipboard_field";

const HINTS = {
    account_number: { ar: "رقم الحساب", en: "Account Number" },
    x_odo20_iban: { ar: "الآيبان", en: "IBAN" },
};

patch(CopyClipboardCharField.prototype, {
    get fieldProps() {
        const props = super.fieldProps;
        const hint = this.props.record.resModel === "res.partner.bank" && HINTS[this.props.name];
        if (hint && !props.placeholder) {
            return { ...props, placeholder: (user.lang || "").startsWith("ar") ? hint.ar : hint.en };
        }
        return props;
    },
});

// the copy icons that are always shown (static/src/copy_always.xml)
const ALWAYS = {
    "res.partner.bank": ["account_number", "x_odo20_iban"],
    "res.partner": ["complete_name"],
};
const alwaysCopy = {
    get odo20AlwaysCopy() {
        const names = ALWAYS[this.props.record.resModel];
        return !!names && names.includes(this.props.name);
    },
};
patch(CopyClipboardCharField.prototype, alwaysCopy);
patch(CopyClipboardButtonField.prototype, alwaysCopy);
