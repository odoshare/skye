/*
 * Skye app menus (20_052_app_menus): the app name and its menus are shown in a row under the coloured line of
 * the tiles (20_051_tiles), not in the header. Only in some apps (SECTIONS_APPS); the other apps: tiles only.
 * Owl 3 (Odoo 20): patch of the tiles bar component.
 */
import { Dropdown } from "@web/core/dropdown/dropdown";
import { DropdownItem } from "@web/core/dropdown/dropdown_item";
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { Odo20TilesBar, SKYE_BLUE } from "@20_051_tiles/tiles";

// Apps whose menus are shown in the row: Accounting / Invoicing, Inventory, Apps, Settings and Point of Sale
const SECTIONS_APPS =
    /^((account|om_account)[a-z_]*\.menu_(finance|accounting)|stock\.menu_stock_root|base\.menu_management|base\.menu_administration|point_of_sale\.menu_point_root)$/;

// Menus shown directly in the row instead of a dropdown: Point of Sale "Orders" -> Orders, Sessions, Payments
// (and Customers) side by side; "Reporting" -> its reports side by side
const FLATTEN = {
    "point_of_sale.menu_point_root": ["point_of_sale.menu_point_of_sale", "point_of_sale.menu_point_rep"],
};

// Per app: menus not shown in the row (HIDE), menus whose items go at the top of another menu group and that are
// then not shown themselves (MOVE: from -> into; kept as they are when "into" is not visible to the user),
// the app name shown, and the menu opened by a click on the app name (HOME)
const APP_RULES = {
    "point_of_sale.menu_point_root": {
        hide: ["point_of_sale.menu_pos_dashboard"],
        move: { "point_of_sale.pos_config_menu_catalog": "point_of_sale.pos_menu_products_configuration" },
        name: { ar: "نقاط البيع", en: "Points of Sale" },
        home: "point_of_sale.menu_pos_dashboard",
        // the reports are now in the row next to the Orders menu: a name of its own
        rename: { "point_of_sale.menu_report_pos_order_all": { ar: "تحليل الطلبات", en: "Orders Analysis" } },
    },
};

const isAr = () => (user.lang || "").startsWith("ar");

function findNode(nodes, xmlid) {
    for (const n of nodes) {
        if (n.xmlid === xmlid) {
            return n;
        }
        const sub = findNode(n.childrenTree || [], xmlid);
        if (sub) {
            return sub;
        }
    }
    return false;
}

// copy of the tree (the menu service keeps its own nodes): hide / move by the rules of the app
function applyRules(sections, rules) {
    const copy = (n) => ({ ...n, childrenTree: (n.childrenTree || []).map(copy) });
    let tree = sections.map(copy);
    for (const [from, into] of Object.entries(rules.move || {})) {
        const src = tree.find((n) => n.xmlid === from);
        const dest = findNode(tree, into);
        if (src && dest) {
            dest.childrenTree = [...src.childrenTree, ...dest.childrenTree];
            tree = tree.filter((n) => n !== src);
        }
    }
    for (const [xmlid, name] of Object.entries(rules.rename || {})) {
        const node = findNode(tree, xmlid);
        if (node) {
            node.name = isAr() ? name.ar : name.en;
        }
    }
    const hide = rules.hide || [];
    return tree.filter((n) => !hide.includes(n.xmlid));
}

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
        const flatTree = flat ? sections.flatMap((s) => (flat.includes(s.xmlid) ? s.childrenTree || [] : [s])) : sections;
        const rules = APP_RULES[app.xmlid];
        return rules ? applyRules(flatTree, rules) : flatTree;
    },

    // Name of the app at the start of the row (e.g. "نقاط البيع")
    get appName() {
        const app = this.currentApp;
        const rules = app && APP_RULES[app.xmlid];
        return rules && rules.name ? (isAr() ? rules.name.ar : rules.name.en) : app ? app.name : "";
    },

    // Menu opened by a click on the app name (e.g. the Point of Sale dashboard)
    get appHomeMenu() {
        const app = this.currentApp;
        const rules = app && APP_RULES[app.xmlid];
        if (!rules || !rules.home) {
            return false;
        }
        return findNode(this.menuService.getMenuAsTree(app.id).childrenTree, rules.home);
    },

    get appClass() {
        const home = this.appHomeMenu;
        return (
            "o_odo20_app" +
            (home ? " o_odo20_app_link" : "") +
            (home && home.actionID === this.state.activeActionId ? " o_odo20_app_active" : "")
        );
    },

    onAppClick() {
        const home = this.appHomeMenu;
        if (home) {
            this.onMenuSelected(home);
        }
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
