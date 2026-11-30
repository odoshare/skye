/*
 * Skye user avatar (20_057_user_avatar): a user without a photo of his own shows the picture of Skye (a man in
 * a suit) in the header instead of Odoo's letter on a coloured square (also the SVG letter Odoo 20 stores for new
 * users); a user with a photo shows his photo.
 * Owl 3 (Odoo 20): the picture is kept in a proxy read by the template, so the avatar is redrawn when it is known.
 */
import { onWillStart, proxy } from "@odoo/owl";
import { user } from "@web/core/user";
import { useService } from "@web/core/utils/hooks";
import { patch } from "@web/core/utils/patch";
import { UserMenu } from "@web/webclient/user_menu/user_menu";

const DEFAULT_AVATAR = "/20_057_user_avatar/static/img/user_default.svg";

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
                    this.odo20Avatar.src = DEFAULT_AVATAR;
                }
            } catch {
                // keep Odoo's avatar
            }
        });
    },
});
