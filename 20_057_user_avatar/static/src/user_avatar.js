/*
 * Skye user avatar (20_057_user_avatar): every user shows the picture of Skye (a faceless man, the same for everyone,
 * each user in his own colour, from his id), in the header and everywhere Odoo shows the avatar of a user (lists,
 * chatter, history...), whatever photo he has. Customers / vendors keep their pictures.
 * Owl 3 (Odoo 20): the picture is kept in a proxy read by the template, so the avatar is redrawn when it is known.
 */
import { proxy } from "@odoo/owl";
import { user } from "@web/core/user";
import { registry } from "@web/core/registry";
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

// ---------------- every avatar of a user, everywhere (Wael 2026-12-01: «لسه الصورة دي متغيرتش») ----------------
// Odoo draws the avatars of users in many templates (lists: salesperson, chatter, activity, history...) with links like
// /web/image/res.users/7/avatar_128 or /web/image/res.partner/3/avatar_128 (the partner of a user). One watcher of the
// page puts the faceless man in the colour of the user in place of any of them, whatever photo the user has. The
// pictures of customers / vendors (partners without a user) are not touched.
const PARTNER_USER = new Map(); // partner id -> user id (internal users, archived too)
const RE_PATH = /\/web\/image\/(res\.users|res\.partner)\/(\d+)\/(avatar|image)_\d+/;
const RE_QUERY = /\/web\/image\?(?=.*model=(res\.users|res\.partner))(?=.*\bid=(\d+))(?=.*field=(avatar|image)_\d+)/;

function userOf(src) {
    const m = RE_PATH.exec(src) || RE_QUERY.exec(src);
    if (!m) {
        return null;
    }
    const id = parseInt(m[2]);
    return m[1] === "res.users" ? id : PARTNER_USER.get(id) || null;
}

function fixImg(img) {
    const src = img.getAttribute("src") || "";
    if (!src || src.startsWith("data:")) {
        return;
    }
    const uid = userOf(src);
    if (uid) {
        img.setAttribute("src", userAvatarSrc(uid));
    }
}

function fixAll(root) {
    if (root.tagName === "IMG") {
        fixImg(root);
    }
    if (root.querySelectorAll) {
        for (const img of root.querySelectorAll("img[src*='/web/image']")) {
            fixImg(img);
        }
    }
}

registry.category("services").add("odo20_user_avatars", {
    dependencies: ["orm"],
    async start(env, { orm }) {
        try {
            const users = await orm.searchRead("res.users", [["share", "=", false]], ["partner_id"], {
                context: { active_test: false },
            });
            for (const u of users) {
                if (u.partner_id) {
                    PARTNER_USER.set(u.partner_id[0] ?? u.partner_id.id ?? u.partner_id, u.id);
                }
            }
        } catch {
            // the users that cannot be read keep their link; res.users links are still replaced
        }
        fixAll(document.body);
        new MutationObserver((records) => {
            for (const r of records) {
                if (r.type === "attributes") {
                    if (r.target.tagName === "IMG") {
                        fixImg(r.target);
                    }
                } else {
                    for (const n of r.addedNodes) {
                        if (n.nodeType === 1) {
                            fixAll(n);
                        }
                    }
                }
            }
        }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
    },
});

// the header: always the faceless man in the colour of the user (his own photo too, Wael 2026-12-01)
patch(UserMenu.prototype, {
    setup() {
        super.setup(...arguments);
        this.odo20Avatar = proxy({ src: false });
        this.odo20Avatar.src = userAvatarSrc(user.userId);
    },
});
