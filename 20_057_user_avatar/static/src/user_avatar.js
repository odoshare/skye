/*
 * Skye user avatar (20_057_user_avatar): a user without a photo of his own shows the picture of Skye (a faceless man,
 * the same for everyone, each user in his own colour, from his id) in the header instead of Odoo's letter on a coloured square (also the SVG letter Odoo 20 stores for new
 * users); a user with a photo shows his photo.
 * Owl 3 (Odoo 20): the picture is kept in a proxy read by the template, so the avatar is redrawn when it is known.
 */
import { onWillStart, proxy } from "@odoo/owl";
import { user } from "@web/core/user";
import { useService } from "@web/core/utils/hooks";
import { patch } from "@web/core/utils/patch";
import { UserMenu } from "@web/webclient/user_menu/user_menu";

// the colours of the users (one per user: his id decides, so it never changes); static/img/user_default.svg is the first
const COLORS = ["#1971C2", "#E8590C", "#2B8A3E", "#C92A2A", "#7048E8", "#0B7285", "#F08C00", "#A61E4D", "#087F5B", "#364FC7"];

/** the faceless man in the colour of this user (on a light ground of the same colour) */
export function userAvatarSrc(userId) {
    const c = COLORS[Math.abs(userId || 0) % COLORS.length];
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><clipPath id="r"><rect width="120" height="120" rx="26"/></clipPath></defs>` +
        `<g clip-path="url(#r)"><rect width="120" height="120" fill="#FFFFFF"/><rect width="120" height="120" fill="${c}" fill-opacity="0.13"/>` +
        `<circle cx="60" cy="46" r="21" fill="${c}"/><path d="M18 124 Q20 76 60 76 Q100 76 102 124 Z" fill="${c}"/></g></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

patch(UserMenu.prototype, {
    setup() {
        super.setup(...arguments);
        this.odo20Avatar = proxy({ src: false });
        const orm = useService("orm");
        onWillStart(async () => {
            try {
                // Odoo 20 stores a generated SVG (letter on a coloured square) for new users: not a photo of his own
                const own = await orm.searchCount("ir.attachment", [
                    ["res_model", "=", "res.partner"],
                    ["res_field", "=", "image_1920"],
                    ["res_id", "=", user.partnerId],
                    ["mimetype", "!=", "image/svg+xml"],
                ]);
                if (!own) {
                    this.odo20Avatar.src = userAvatarSrc(user.userId);
                }
            } catch {
                // keep Odoo's avatar
            }
        });
    },
});
