/*
 * Skye app menus (20_052_app_menus): the app name and its menus are shown in a row under the coloured line of
 * the tiles (20_051_tiles), not in the header. Only in some apps (SECTIONS_APPS); the other apps: tiles only.
 * Owl 3 (Odoo 20): patch of the tiles bar component.
 */
import { Dropdown } from "@web/core/dropdown/dropdown";
import { DropdownItem } from "@web/core/dropdown/dropdown_item";
import { patch } from "@web/core/utils/patch";
import { Odo20TilesBar, SKYE_BLUE } from "@20_051_tiles/tiles";

// Apps whose menus are shown in the row: Accounting / Invoicing, Inventory, Apps, Settings and Point of Sale
const SECTIONS_APPS =
    /^((account|om_account)[a-z_]*\.menu_(finance|accounting)|stock\.menu_stock_root|base\.menu_management|base\.menu_administration|point_of_sale\.menu_point_root)$/;

// Menus shown directly in the row instead of a dropdown: Point of Sale "Orders" -> Orders, Sessions, Payments
// (and Customers) side by side
const FLATTEN = {
    "point_of_sale.menu_point_root": ["point_of_sale.menu_point_of_sale"],
};

Odo20TilesBar.components = { ...Odo20TilesBar.components, Dropdown, DropdownItem };

patch(Odo20TilesBar.prototype, {
    // Not shown on a screen opened by a tile without "Show app menus" while the screen shown is a tile screen
    // (choosing a menu item, or reaching a screen that is not a tile, shows them again), nor on a screen opened
    // by a tile whose screen has no app menu
    get showSections() {
        const active = this.activeTile;
        // a screen with its own side menu (e.g. the accounts and inventory pages): never the app menus row
        if (active && active.extra && active.ownMenu) {
            return false;
        }
        if (
            active &&
            ((active.extra && !active.menu && this.state.lastTileId === active.id) ||
                (!active.extra && active.x_action_id[0] === this.state.noMenuActionId))
        ) {
            return false;
        }
        const last = this.state.lastTileId && this.state.tiles.find((t) => t.id === this.state.lastTileId);
        if (last && !last.extra && !last.x_show_menus && this.isTileAction(this.state.activeActionId)) {
            return false;
        }
        const app = this.currentApp;
        return !!(app && SECTIONS_APPS.test(app.xmlid || "") && this.appSections.length);
    },

    // Icon of the app at the start of the row (Material Symbols)
    get appIcon() {
        const x = (this.currentApp && this.currentApp.xmlid) || "";
        if (x.startsWith("point_of_sale")) {
            return "storefront";
        }
        if (x.startsWith("stock")) {
            return "inventory_2";
        }
        if (x === "base.menu_administration") {
            return "tune";
        }
        if (x === "base.menu_management") {
            return "apps";
        }
        if (/account/.test(x)) {
            return "calculate";
        }
        return "folder_open";
    },

    // Accent colour of the row: colour of the active tile (or of the tile of the app), otherwise Skye blue
    get sectionsStyle() {
        const app = this.currentApp;
        const tile =
            this.activeTile ||
            (app && this.state.tiles.find((t) => t.extra && t.menu && t.menu === app.xmlid)) ||
            (app && this.state.tiles.find((t) => !t.extra && t.x_show_menus && this.appOfAction(t) === app.id));
        return `--odo20-accent-c: ${(tile && tile.x_color) || SKYE_BLUE};`;
    },

    appOfAction(tile) {
        const menu = this.menuService.getAll().find((m) => m.actionID === tile.x_action_id[0]);
        return menu ? menu.appID : false;
    },

    get appSections() {
        const app = this.currentApp;
        if (!app) {
            return [];
        }
        const sections = this.menuService.getMenuAsTree(app.id).childrenTree;
        const flat = FLATTEN[app.xmlid];
        return flat ? sections.flatMap((s) => (flat.includes(s.xmlid) ? s.childrenTree || [] : [s])) : sections;
    },

    // Menu (leaf) of the screen shown, and the top-level section that contains it (highlighted)
    get activeMenuId() {
        const id = this.state.activeActionId;
        if (!id) {
            return false;
        }
        const find = (nodes) => {
            for (const n of nodes) {
                if (n.actionID === id) {
                    return n.id;
                }
                const sub = find(n.childrenTree || []);
                if (sub) {
                    return sub;
                }
            }
            return false;
        };
        return find(this.appSections);
    },

    get activeSectionId() {
        const leaf = this.activeMenuId;
        if (!leaf) {
            return false;
        }
        const contains = (node) => node.id === leaf || (node.childrenTree || []).some(contains);
        const section = this.appSections.find(contains);
        return section ? section.id : false;
    },

    onMenuSelected(menu) {
        this.state.lastTileId = false;
        this.menuService.selectMenu(menu);
    },

    sectionClass(section) {
        return "o_odo20_section" + (section.id === this.activeSectionId ? " o_odo20_section_active" : "");
    },

    itemClass(item, sub) {
        return (
            "o_odo20_menu_item" +
            (sub ? " o_odo20_menu_sub" : "") +
            (item.id === this.activeMenuId ? " o_odo20_menu_item_active" : "")
        );
    },
});
