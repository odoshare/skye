/** 20_075_admin_access: the apps menu of the top bar (and its sidebar on small screens) is shown to administrators only
 *  (Settings group). Other users move with the tiles of the theme. */
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { NavBar } from "@web/webclient/navbar/navbar";

patch(NavBar.prototype, {
    get odo20ShowApps() {
        return user.isSystem;
    },
});
