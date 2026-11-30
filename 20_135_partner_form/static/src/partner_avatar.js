/** @odoo-module **/
/*
 * The picture of a customer / vendor without a photo (Wael 2026-11-30, choice «ج»): a square in the colour of the
 * screen (customers blue, vendors teal...) with a white building for a company or a white person for an individual.
 * Follows «فرد / شركة» live. A real photo, once added, is shown as before.
 */
import { patch } from "@web/core/utils/patch";
import { ContactImageField } from "@web/views/fields/contact_image/contact_image_field";

// white on a transparent ground: the square and the colour come from the CSS (var(--odo20-new), partner_form.scss),
// so they follow the screen even when it gets its colour after the picture; the windows are holes in the building
const SVG = {
    company:
        '<path fill="#fff" fill-rule="evenodd" d="M39 34h24a3 3 0 0 1 3 3v55H36V37a3 3 0 0 1 3-3z' +
        "M42 42v7h7v-7zM53 42v7h7v-7zM42 55v7h7v-7zM53 55v7h7v-7zM42 68v7h7v-7zM53 68v7h7v-7z\"/>" +
        '<rect x="66" y="54" width="18" height="38" rx="3" fill="#fff" fill-opacity="0.6"/>' +
        '<rect x="28" y="92" width="64" height="3" rx="1.5" fill="#fff"/>',
    person: '<circle cx="60" cy="46" r="16" fill="#fff"/><path d="M28 100 Q30 70 60 70 Q90 70 92 100 Z" fill="#fff"/>',
};

function placeholderSvg(kind) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${SVG[kind] || SVG.company}</svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

function isPlaceholder(field) {
    const record = field.props.record;
    return record.resModel === "res.partner" && (!record.data[field.props.name] || !field.state.isValid);
}

patch(ContactImageField.prototype, {
    getUrl(imageFieldName) {
        if (isPlaceholder(this)) {
            const data = this.props.record.data;
            const kind = data.x_odo20_partner_kind || (data.is_company === false ? "person" : "company");
            return placeholderSvg(kind);
        }
        return super.getUrl(...arguments);
    },
    get imgClass() {
        return super.imgClass + (isPlaceholder(this) ? " o_odo20_avatar_ph" : "");
    },
});
