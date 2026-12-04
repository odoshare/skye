/*
 * Skye tiles (20_051_tiles): shortcut tiles bar + coloured line, inserted under the header. Tiles come from
 * the manual model x_odo20_tile (Settings > Interface Shortcuts). The app menus row under the line is added by
 * 20_052_app_menus (patch of this component). Owl 3 (Odoo 20).
 */
import { Component, onMounted, onWillStart, onWillUnmount, proxy } from "@odoo/owl";
import { browser } from "@web/core/browser/browser";
import { registry } from "@web/core/registry";
import { user } from "@web/core/user";
import { useBus, useService } from "@web/core/utils/hooks";
import { render } from "@web/owl2/utils";
import { WebClient } from "@web/webclient/webclient";
import { NavBar } from "@web/webclient/navbar/navbar";
import { patch } from "@web/core/utils/patch";

// The Accounting / Invoicing app, whatever module defines its root menu
const ACCOUNTING_APP = /^(account|om_account)[a-z_]*\.menu_(finance|accounting)$/;
export const SKYE_BLUE = "#1971C2";

// The open section (name, icon, colour of its tile), shown in the top header next to the company name
export const odo20Section = proxy({ name: "", icon: "", color: "", open: null });
// Odoo 20 has no Font Awesome: icons are Material Symbols names (<i class="oi" data-icon="receipt_long"/>).
// Font Awesome names typed in "Interface Shortcuts" (or kept from Skye 17) are translated with this table.
const FA_TO_OI = {
    "fa-file-text": "description", "fa-file-text-o": "receipt_long", "fa-calculator": "calculate",
    "fa-undo": "undo", "fa-shopping-bag": "shopping_bag", "fa-shopping-cart": "shopping_cart", "fa-reply": "reply",
    "fa-cubes": "inventory_2", "fa-cube": "deployed_code", "fa-users": "group", "fa-user": "person",
    "fa-truck": "local_shipping", "fa-arrow-down": "arrow_downward", "fa-arrow-up": "arrow_upward",
    "fa-list": "account_tree", "fa-bar-chart": "bar_chart", "fa-cog": "settings", "fa-th-large": "apps",
    "fa-exchange": "swap_horiz", "fa-home": "home", "fa-shopping-basket": "shopping_basket", "fa-money": "payments",
    "fa-bank": "account_balance", "fa-university": "account_balance", "fa-credit-card": "credit_card",
    "fa-tags": "sell", "fa-tag": "sell", "fa-sliders": "tune", "fa-folder-open": "folder_open",
    "fa-briefcase": "work", "fa-tasks": "task", "fa-building": "business", "fa-circle": "circle",
};
export function odo20IconName(icon) {
    const name = String(icon || "").trim().replace(/^fa\s+/, "");
    if (!name) {
        return "circle";
    }
    if (name.startsWith("fa-")) {
        return FA_TO_OI[name] || "circle";
    }
    return name;
}

export class Odo20TilesBar extends Component {
    static template = "20_051_tiles.TilesBar";
    static components = {};

    setup() {
        this.orm = useService("orm");
        this.actionService = useService("action");
        this.menuService = useService("menu");
        this.state = proxy({
            tiles: [],
            activeActionId: false,
            activeTag: false,
            pendingTileId: false,
            noMenuActionId: false,
            lastTileId: false,
        });
        onWillStart(async () => {
            try {
                const tiles = await this.orm.searchRead(
                    "x_odo20_tile",
                    [["x_active", "=", true]],
                    ["x_name", "x_subtitle", "x_icon", "x_color", "x_action_id", "x_admin_only", "x_show_menus"],
                    { order: "x_sequence asc, id asc" }
                );
                // "Administrators only" tiles are hidden for the other users
                const regular = tiles.filter((tile) => !tile.x_admin_only || user.isSystem);
                const extras = await this.placeReplacingTiles(this.extraTiles(), regular);
                this.state.tiles = [...extras, ...regular];
            } catch {
                this.state.tiles = this.extraTiles();
            }
        });
        useBus(this.env.bus, "ACTION_MANAGER:UI-UPDATED", () => this.updateActive());
        // a section screen tells its colour (section modules)
        useBus(this.env.bus, "ODO20:SECTION-COLOR", () => this.applyTileColor());
        // Re-rendered when the current app changes (app menus row of 20_052_app_menus) (Odoo may also set the app from the URL
        // after the screen is loaded, e.g. browser back: check again)
        useBus(this.env.bus, "MENUS:APP-CHANGED", () => {
            this.syncApp(this.state.activeActionId);
            render(this);
        });
        // Warm Odoo's action cache for every tile in the background, so the first click is faster
        onMounted(() => {
            this.prefetchTimer = browser.setTimeout(() => this.prefetchActions(), 1500);
        });
        onWillUnmount(() => browser.clearTimeout(this.prefetchTimer));
    }

    /*
     * Fixed tiles added by other modules (e.g. a "Home" page), shown first, through the registry category
     * "odo20_theme_extra_tiles" (no dependency between the modules). Entry:
     * { sequence, name: {ar, en}, subtitle: {ar, en}, icon, color, action (xml id or client action), tag (client
     *   action tag), menu (optional xml id of its app menu, set as current app on click),
     *   replaces (optional xml id of a window action: the tile takes the place of the regular tile of that action),
     *   replacesNames (optional names of a regular tile to replace when no tile opens that action),
     *   ownMenu (optional: the screen has its own side menu, the app menus row is never shown on it) }
     */
    extraTiles() {
        const ar = (user.lang || "").startsWith("ar");
        return registry
            .category("odo20_theme_extra_tiles")
            .getEntries()
            .map(([key, t]) => ({
                id: `extra_${key}`,
                extra: true,
                sequence: t.sequence || 0,
                x_name: ar ? t.name.ar : t.name.en,
                x_subtitle: t.subtitle ? (ar ? t.subtitle.ar : t.subtitle.en) : "",
                x_icon: t.icon,
                x_color: t.color,
                x_action_id: false,
                action: t.action,
                tag: t.tag,
                menu: t.menu || false,
                replaces: t.replaces || false,
                replacesNames: t.replacesNames || [],
                ownMenu: !!t.ownMenu,
            }))
            .sort((a, b) => a.sequence - b.sequence);
    }

    /*
     * Extra tiles with "replaces" take the place of the regular tile that opens that action: same position, name,
     * icon and colour (as set in "Interface Shortcuts"), but they open the extra tile's screen.
     */
    async placeReplacingTiles(extras, regular) {
        const replacing = extras.filter((t) => t.replaces);
        if (!replacing.length) {
            return extras;
        }
        let ids = {};
        try {
            const domain = [];
            replacing.forEach((t, i) => {
                const [module, name] = t.replaces.split(".");
                if (i > 0) {
                    domain.unshift("|");
                }
                domain.push("&", ["module", "=", module], ["name", "=", name]);
            });
            const rows = await this.orm.searchRead("ir.model.data", domain, ["module", "name", "res_id"]);
            ids = Object.fromEntries(rows.map((r) => [`${r.module}.${r.name}`, r.res_id]));
        } catch {
            // users other than administrators cannot read ir.model.data: place by the tile names only
            ids = {};
        }
        const placed = new Set();
        for (const t of replacing) {
            const actionId = ids[t.replaces];
            let index = actionId
                ? regular.findIndex((tile) => tile.x_action_id && tile.x_action_id[0] === actionId)
                : -1;
            if (index < 0 && t.replacesNames.length) {
                const names = t.replacesNames.map((n) => n.trim().toLowerCase());
                index = regular.findIndex((tile) =>
                    names.includes(String(tile.x_name || "").trim().toLowerCase())
                );
            }
            if (index < 0) {
                continue;
            }
            const old = regular[index];
            regular[index] = {
                ...t,
                x_name: old.x_name || t.x_name,
                x_subtitle: old.x_subtitle || t.x_subtitle,
                x_icon: old.x_icon || t.x_icon,
                x_color: old.x_color || t.x_color,
            };
            placed.add(t.id);
        }
        return extras.filter((t) => !placed.has(t.id));
    }

    updateActive() {
        const controller = this.actionService.currentController;
        const action = (controller && controller.action) || {};
        this.state.activeActionId = action.id || false;
        this.state.activeTag = action.tag || false;
        this.syncApp(action.id);
        this.applyTileColor();
    }

    // Colour of the open tile: "New" button, totals row, tinted control panel (20_050_theme reads --odo20-new)
    applyTileColor() {
        const tile = this.activeTile;
        let color = tile && tile.x_color;
        if (!color) {
            // a section screen opened without its tile (smart button, link...): the colour of that section's tile,
            // else the section's default colour (data set on body by the section modules 20_150... 20_425)
            const d = document.body.dataset;
            if (d.odo20SecAction) {
                const own = this.state.tiles.find((t) => t.x_action_id && String(t.x_action_id[0]) === d.odo20SecAction);
                color = own && own.x_color;
            }
            color = color || d.odo20SecColor || false;
        }
        odo20Section.name = (tile && tile.x_name) || "";
        odo20Section.icon = tile ? odo20IconName(tile.x_icon) : "";
        odo20Section.color = color || "";
        // a click on the section in the header does exactly what a click on its tile does
        odo20Section.open = tile ? () => this.onTileClick(tile) : null;
        if (color) {
            document.body.style.setProperty("--odo20-new", color);
        } else {
            document.body.style.removeProperty("--odo20-new");
        }
        document.body.classList.toggle("o_odo20_tinted", !!color);
    }

    /*
     * Keep Odoo's current app in step with the screen really shown, whatever the way it was opened (tile, apps
     * menu, breadcrumbs, browser back / forward, URL): if the current app has no menu for this action but another
     * app has one, that app becomes the current one.
     */
    syncApp(actionId) {
        if (!actionId) {
            return;
        }
        const menus = this.menuService.getAll().filter((m) => m.actionID === actionId);
        if (!menus.length) {
            return;
        }
        const app = this.menuService.getCurrentApp();
        if (!app || !menus.some((m) => m.appID === app.id)) {
            this.menuService.setCurrentMenu(menus[0]);
        }
    }

    get activeTile() {
        return this.state.tiles.find((tile) =>
            tile.extra
                ? tile.tag && tile.tag === this.state.activeTag
                : tile.x_action_id && tile.x_action_id[0] === this.state.activeActionId
        );
    }

    get currentApp() {
        return this.menuService.getCurrentApp();
    }

    isTileAction(actionId) {
        return !!actionId && this.state.tiles.some((t) => t.x_action_id && t.x_action_id[0] === actionId);
    }

    tileClass(tile) {
        const active = this.activeTile;
        return "o_odo20_tile" + (active && active.id === tile.id ? " o_odo20_tile_active" : "");
    }

    tileStyle(tile) {
        return `--odo20-tile-color: ${(tile && tile.x_color) || SKYE_BLUE};`;
    }

    iconClass(tile) {
        return "oi" + (this.state.pendingTileId === tile.id ? " oi-spin" : "");
    }

    iconName(tile) {
        return this.state.pendingTileId === tile.id ? "progress_activity" : odo20IconName(tile.x_icon);
    }

    async prefetchActions() {
        for (const tile of this.state.tiles) {
            if (tile.x_action_id) {
                try {
                    await this.actionService.loadAction(tile.x_action_id[0]);
                } catch {
                    // ignore: the action is loaded normally on click
                }
            }
        }
    }

    async onTileClick(tile) {
        if (this.state.pendingTileId) {
            return;
        }
        this.state.lastTileId = tile.id;
        if (tile.extra) {
            this.state.activeTag = tile.tag;
            this.state.activeActionId = false;
            this.state.pendingTileId = tile.id;
            const menu = tile.menu && this.menuService.getAll().find((m) => m.xmlid === tile.menu);
            if (menu) {
                this.menuService.setCurrentMenu(menu);
            }
            try {
                await this.actionService.doAction(tile.action, { clearBreadcrumbs: true });
            } finally {
                this.state.pendingTileId = false;
            }
            return;
        }
        if (!tile.x_action_id) {
            return;
        }
        const actionId = tile.x_action_id[0];
        // Immediate feedback: highlight the tile and show a spinner while the screen loads
        this.state.activeActionId = actionId;
        this.state.pendingTileId = tile.id;
        // Update the app menus at the same time (not after the screen has loaded)
        let menu = this.menuService.getAll().find((m) => m.actionID === actionId);
        if (!menu && tile.x_show_menus) {
            // a tile with "Show app menus" whose screen has no menu of its own: attach it to Accounting / Invoicing
            menu = this.menuService.getApps().find((app) => ACCOUNTING_APP.test(app.xmlid || ""));
        }
        if (menu) {
            this.menuService.setCurrentMenu(menu);
        }
        this.state.noMenuActionId = menu ? false : actionId;
        try {
            await this.actionService.doAction(actionId, { clearBreadcrumbs: true });
        } finally {
            this.state.pendingTileId = false;
        }
    }
}

WebClient.components = { ...WebClient.components, Odo20TilesBar };


// Top header: name of the open section (tile) after the company name
patch(NavBar.prototype, {
    get odo20Section() {
        return odo20Section;
    },
    odo20OpenSection() {
        if (odo20Section.open) {
            odo20Section.open();
        }
    },
});
