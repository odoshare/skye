/** 20_075_admin_access: users hidden from the searches of the interface (users screen, lists, drop-downs, filters,
 *  groupings). Every search on res.users gets: support account -> nothing; administrator -> not the support accounts;
 *  other users -> himself and the users that are not administrators (field x_odo20_admin_level, 2 / 1 / 0).
 *  Reading stays allowed on the server so that documents made by an administrator still show his name and picture. */
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { ORM } from "@web/core/orm_plugin";

const SUPPORT = ["info@saudiodoo.com", "odoo@saudiodoo.com", "help@saudiodoo.com"];
const SEARCH_METHODS = [
    "web_search_read", "search_read", "search", "search_count", "name_search", "web_name_search",
    "formatted_read_group", "formatted_read_grouping_sets", "web_read_group", "read_progress_bar",
];

function hiddenDomain() {
    if (SUPPORT.includes(user.login) || user.userId === 1) {
        return null;
    }
    if (user.isSystem) {
        return [["x_odo20_admin_level", "<", 2]];
    }
    return ["|", ["id", "=", user.userId], ["x_odo20_admin_level", "=", 0]];
}

patch(ORM.prototype, {
    call(model, method, args = [], kwargs = {}) {
        if (model === "res.users" && SEARCH_METHODS.includes(method)) {
            const hide = hiddenDomain();
            if (hide) {
                if (Array.isArray(kwargs.domain) || !["search", "search_count"].includes(method) || !Array.isArray(args[0])) {
                    kwargs = { ...kwargs, domain: ["&", ...hide, ...(kwargs.domain && kwargs.domain.length ? kwargs.domain : [[1, "=", 1]])] };
                } else {
                    args = [["&", ...hide, ...(args[0].length ? args[0] : [[1, "=", 1]])], ...args.slice(1)];
                }
            }
        }
        return super.call(model, method, args, kwargs);
    },
});
