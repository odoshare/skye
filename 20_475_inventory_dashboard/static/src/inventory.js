/**
 * Inventory page (client action "20_475_inventory_dashboard").
 *
 * A side menu with the inventory sections and, beside it, the chosen section:
 *  - "Items" is this module's own screen: summary cards, status tabs, search, a table of the storable goods
 *    (quantity per warehouse, average cost, value, status) and archive / restore of the selected items;
 *  - every other section is the Odoo screen of that function (its window action, or the window action returned by
 *    its server action), shown inside the page with the Odoo View component, so all Odoo functions stay as they are
 *    (search, filters, grouping, new, inline editing, apply counts...). Opening a record opens its Odoo form.
 * Sections whose action is not in the database (e.g. manufacturing without MRP) or that the user cannot open are
 * hidden. Item status: out of stock = quantity <= 0; low = below the minimum of its reordering rules; else in stock.
 *
 * Also registers the "Inventory" tile of the odo20 backend theme, in place of its Inventory Overview tile.
 */
import { Component, onWillStart, proxy, useProps } from "@odoo/owl";
import { user } from "@web/core/user";
import { rpc } from "@web/core/network/rpc";
import { makeContext } from "@web/core/context";
import { Domain } from "@web/core/domain";
import { standardActionServiceProps } from "@web/webclient/actions/action_plugin";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { View } from "@web/views/view";

// tag of this page, also given to the forms opened from it (see openRecord)
const PAGE_TAG = "20_475_inventory_dashboard";

const TEXTS = {
    ar: {
        title: "المخزون",
        reports: "التقارير",
        operations: "العمليات",
        settingsGroup: "الإعدادات",
        itemsSub: "إدارة أصناف المخزون وكمياتها في كل مستودع",
        create: "إنشاء صنف",
        import: "استيراد",
        refresh: "تحديث",
        value: "قيمة المخزون",
        activeItems: "الأصناف النشطة",
        low: "تحت الحد الأدنى",
        out: "نفدت كميتها",
        openCounts: "جرد لم يُطبَّق",
        all: "الكل",
        inStock: "متوفر",
        lowTab: "منخفض",
        outTab: "نفد",
        archived: "مؤرشف",
        search: "بحث بالاسم أو الرمز أو الباركود…",
        name: "الاسم",
        code: "الرمز",
        category: "الفئة",
        uom: "الوحدة",
        qty: "الكمية",
        total: "الإجمالي",
        cost: "متوسط التكلفة",
        valueCol: "القيمة",
        status: "الحالة",
        selected: (n) => (n === 1 ? "صنف واحد محدد" : n === 2 ? "صنفان محددان" : n <= 10 ? `${n} أصناف محددة` : `${n} صنفاً محدداً`),
        archive: "أرشفة",
        restore: "استعادة",
        showing: (a, b, n) => `عرض ${a} – ${b} من ${n}`,
        empty: "لا توجد أصناف",
        loading: "جارٍ تحميل البيانات…",
        noAccess: "لا يمكن فتح هذه الصفحة: لا تملك الصلاحية اللازمة.",
        minHint: "الحد الأدنى من قواعد إعادة الطلب",
        sections: {
            items: "الأصناف",
            warehouses: "المستودعات",
            categories: "الفئات",
            receipts: "الاستلامات",
            deliveries: "التسليمات",
            internal: "التحويلات الداخلية",
            count: "الجرد والتسويات",
            scrap: "الهدر والتالف",
            replenish: "إعادة الطلب",
            production: "أوامر الإنتاج",
            bom: "الوصفات (قوائم المواد)",
            levels: "مستويات المخزون",
            locations: "المخزون حسب الموقع",
            history: "سجل الحركات",
            settings: "إعدادات المخزون",
        },
    },
    en: {
        title: "Inventory",
        reports: "Reports",
        operations: "Operations",
        settingsGroup: "Settings",
        itemsSub: "Manage the stock items and their quantities in each warehouse",
        create: "New Item",
        import: "Import",
        refresh: "Refresh",
        value: "Stock Value",
        activeItems: "Active Items",
        low: "Below Minimum",
        out: "Out of Stock",
        openCounts: "Counts Not Applied",
        all: "All",
        inStock: "In Stock",
        lowTab: "Low",
        outTab: "Out",
        archived: "Archived",
        search: "Search by name, code or barcode…",
        name: "Name",
        code: "Code",
        category: "Category",
        uom: "Unit",
        qty: "Quantity",
        total: "Total",
        cost: "Average Cost",
        valueCol: "Value",
        status: "Status",
        selected: (n) => `${n} selected`,
        archive: "Archive",
        restore: "Restore",
        showing: (a, b, n) => `${a} – ${b} of ${n}`,
        empty: "No items",
        loading: "Loading data…",
        noAccess: "This page cannot be opened: you do not have the required access.",
        minHint: "Minimum from the reordering rules",
        sections: {
            items: "Items",
            warehouses: "Warehouses",
            categories: "Categories",
            receipts: "Receipts",
            deliveries: "Deliveries",
            internal: "Internal Transfers",
            count: "Counts and Adjustments",
            scrap: "Scrap",
            replenish: "Replenishment",
            production: "Manufacturing Orders",
            bom: "Bills of Materials",
            levels: "Stock Levels",
            locations: "Stock by Location",
            history: "Moves History",
            settings: "Inventory Settings",
        },
    },
};

// side menu: [group, key, icon, action xml id, required group ("a,b": one of them), full screen, model of an optional application]
const MENU = [
    ["", "items", "inventory_2", false],
    ["", "warehouses", "business", "stock.action_warehouse_form"],
    ["", "categories", "account_tree", "product.product_category_action_form"],
    ["operations", "receipts", "download", "stock.method_action_picking_tree_incoming"],
    ["operations", "deliveries", "upload", "stock.method_action_picking_tree_outgoing"],
    // internal transfers: with storage locations or with more than one warehouse
    ["operations", "internal", "swap_horiz", "stock.method_action_picking_tree_internal", "stock.group_stock_multi_locations,stock.group_stock_multi_warehouses"],
    ["operations", "count", "fact_check", "stock.action_view_inventory_tree"],
    ["operations", "scrap", "delete", "stock.stock_scrapped_moves_action"],
    ["operations", "replenish", "autorenew", "stock.action_replenishment"],
    ["operations", "production", "precision_manufacturing", "mrp.mrp_production_action", false, false, "mrp.production"],
    ["operations", "bom", "list_alt", "mrp.mrp_bom_form_action", false, false, "mrp.bom"],
    ["reports", "levels", "bar_chart", "stock.action_product_stock_view"],
    ["reports", "locations", "location_on", "stock.action_view_quants", "stock.group_stock_multi_locations"],
    ["reports", "history", "history", "stock.stock_move_line_action"],
    ["settingsGroup", "settings", "settings", "stock.action_stock_config_settings", "base.group_system", true],
];

const PAGE = 50;
// the last opened section, kept while the page is left for a record and opened again by the breadcrumb
let lastSection = "items";

export class Odo20Inventory extends Component {
    static template = "20_475_inventory_dashboard.Page";
    props = useProps(standardActionServiceProps);
    static components = { View };

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.isArabic = (user.lang || "").startsWith("ar");
        this.t = TEXTS[this.isArabic ? "ar" : "en"];
        const ctx = (this.props.action && this.props.action.context) || {};
        this.viewProps = false;
        this.state = proxy({
            menu: [],
            section: ctx.odo20_section || lastSection,
            viewReady: false,
            viewError: false,
            viewKey: 0,
            loading: true,
            tab: "all",
            search: "",
            page: 0,
            items: [],
            archivedItems: false,
            warehouses: [],
            summary: { value: 0, active: 0, low: 0, out: 0, counts: 0 },
            currency: "",
            selected: {},
        });
        for (const name of ["openSection", "setTab", "onSearch", "openItem", "createItem", "importItems", "reload", "toggle", "toggleAll", "archiveSelected", "prevPage", "nextPage", "fmt", "fmtQty", "openCounts"]) {
            this[name] = this[name].bind(this);
        }
        onWillStart(async () => {
            await this.loadMenu();
            if (!this.state.menu.some((m) => m.items.some((i) => i.key === this.state.section))) {
                this.state.section = "items";
            }
            await this.showSection(this.state.section);
        });
    }

    // ---------------- side menu ----------------
    async loadMenu() {
        // sections of optional applications (e.g. manufacturing): shown only when the user can read their model
        const probes = {};
        await Promise.all(
            MENU.filter((m) => m[6]).map(async (m) => {
                probes[m[6]] = await user.checkAccessRight(m[6], "read").catch(() => false);
            })
        );
        const groups = {};
        await Promise.all(
            MENU.filter((m) => m[4]).map(async (m) => {
                // "a,b": one of the groups is enough
                const results = await Promise.all(m[4].split(",").map((g) => user.hasGroup(g)));
                groups[m[4]] = results.some(Boolean);
            })
        );
        const menu = [];
        for (const [group, key, icon, xmlid, grp, full, model] of MENU) {
            if (model && !probes[model]) {
                continue;
            }
            if (grp && !groups[grp]) {
                continue;
            }
            let g = menu.find((x) => x.group === group);
            if (!g) {
                g = { group, title: group ? this.t[group] : this.t.title, items: [] };
                menu.push(g);
            }
            g.items.push({ key, icon, xmlid, full: !!full, label: this.t.sections[key] });
        }
        this.state.menu = menu;
    }

    menuItem(key) {
        for (const g of this.state.menu) {
            const i = g.items.find((x) => x.key === key);
            if (i) {
                return i;
            }
        }
        return false;
    }

    async openSection(key) {
        const item = this.menuItem(key);
        if (item && item.full) {
            await this.action.doAction(item.xmlid);
            return;
        }
        await this.showSection(key);
    }

    async showSection(key) {
        lastSection = key;
        this.state.section = key;
        this.state.viewError = false;
        this.state.viewReady = false;
        if (key === "items") {
            await this.loadItems();
            return;
        }
        const item = this.menuItem(key);
        try {
            this.viewProps = await this.embeddedView(item.xmlid);
            this.state.viewKey++;
            this.state.viewReady = true;
        } catch {
            this.state.viewError = true;
        }
    }

    /** View props of an Odoo action (window action, or the window action returned by a server action). */
    async embeddedView(xmlid) {
        let act = await rpc("/web/action/load", { action_id: xmlid, context: user.context });
        if (act && act.type === "ir.actions.server") {
            act = await rpc("/web/action/run", { action_id: act.id, context: user.context });
        }
        if (!act || act.type !== "ir.actions.act_window") {
            throw new Error("not a window action");
        }
        const context = makeContext([user.context, act.context || {}]);
        const domain = act.domain ? new Domain(act.domain).toList(context) : [];
        const views = (act.views || []).filter(([, type]) => ["list", "kanban", "form", "pivot", "graph"].includes(type));
        const first = views.find(([, type]) => type === "list") || views[0] || [false, "list"];
        const form = views.find(([, type]) => type === "form");
        const searchId = (act.search_view_id && act.search_view_id[0]) || false;
        const props = {
            resModel: act.res_model,
            type: first[1],
            views: [[first[0], first[1]], [searchId, "search"]],
            context,
            domain,
            display: { controlPanel: {} },
            selectRecord: (resId) => this.openRecord(act.res_model, resId, form ? form[0] : false, context),
            createRecord: () => this.openRecord(act.res_model, false, form ? form[0] : false, context),
        };
        if (first[0]) {
            props.viewId = first[0];
        }
        if (context.group_by) {
            props.groupBy = typeof context.group_by === "string" ? [context.group_by] : context.group_by;
        }
        return props;
    }

    openRecord(resModel, resId, formViewId, context) {
        return this.action.doAction({
            type: "ir.actions.act_window",
            // tag of this page: the tiles bar keeps its tile active (and no app menus) on the opened form
            tag: PAGE_TAG,
            res_model: resModel,
            res_id: resId || undefined,
            views: [[formViewId || false, "form"]],
            context,
        });
    }

    // ---------------- items ----------------
    get baseDomain() {
        return [["type", "=", "consu"], ["is_storable", "=", true]];
    }

    async loadItems() {
        this.state.loading = true;
        try {
            const fields = ["name", "default_code", "barcode", "categ_id", "uom_id", "qty_available", "avg_cost", "total_value", "product_tmpl_id", "active"];
            const [warehouses, items, counts, company] = await Promise.all([
                this.orm.searchRead("stock.warehouse", [], ["name", "code"], { order: "sequence, id" }),
                this.orm.searchRead("product.product", this.baseDomain, fields, { order: "default_code, name, id" }),
                this.orm.searchCount("stock.quant", [["inventory_quantity_set", "=", true]]).catch(() => 0),
                this.orm.read("res.company", [user.activeCompany.id], ["currency_id"]).catch(() => []),
            ]);
            const ids = items.map((i) => i.id);
            // quantity per warehouse (only when there is more than one warehouse)
            const perWh = {};
            if (warehouses.length > 1 && ids.length) {
                await Promise.all(
                    warehouses.map(async (wh) => {
                        const rows = await this.orm.searchRead("product.product", [["id", "in", ids]], ["qty_available"], {
                            context: { warehouse_id: wh.id },
                        });
                        perWh[wh.id] = Object.fromEntries(rows.map((r) => [r.id, r.qty_available]));
                    })
                );
            }
            // minimum quantities of the reordering rules
            const mins = {};
            if (ids.length) {
                const ops = await this.orm
                    .searchRead("stock.warehouse.orderpoint", [["product_id", "in", ids]], ["product_id", "product_min_qty"])
                    .catch(() => []);
                for (const op of ops) {
                    mins[op.product_id[0]] = (mins[op.product_id[0]] || 0) + op.product_min_qty;
                }
            }
            for (const it of items) {
                it.wh = warehouses.map((wh) => (perWh[wh.id] ? perWh[wh.id][it.id] || 0 : it.qty_available));
                it.min = mins[it.id] || 0;
                it.status = this.statusOf(it);
            }
            this.state.warehouses = warehouses;
            this.state.items = items;
            this.state.archivedItems = false;
            this.state.summary = {
                value: items.reduce((s, i) => s + (i.total_value || 0), 0),
                active: items.length,
                low: items.filter((i) => i.status === "low").length,
                out: items.filter((i) => i.status === "out").length,
                counts,
            };
            if (company.length && company[0].currency_id) {
                const cur = await this.orm.read("res.currency", [company[0].currency_id[0]], ["symbol"]).catch(() => []);
                this.state.currency = cur.length ? cur[0].symbol : "";
            }
            if (this.state.tab === "archived") {
                await this.loadArchived();
            }
        } finally {
            this.state.selected = {};
            this.state.loading = false;
        }
    }

    async loadArchived() {
        const fields = ["name", "default_code", "barcode", "categ_id", "uom_id", "qty_available", "avg_cost", "total_value", "product_tmpl_id", "active"];
        const items = await this.orm.searchRead("product.product", [...this.baseDomain, ["active", "=", false]], fields, {
            order: "default_code, name, id",
            context: { active_test: false },
        });
        for (const it of items) {
            it.wh = this.state.warehouses.map(() => it.qty_available);
            it.min = 0;
            it.status = this.statusOf(it);
        }
        this.state.archivedItems = items;
    }

    statusOf(it) {
        if (it.qty_available <= 0) {
            return "out";
        }
        if (it.min > 0 && it.qty_available < it.min) {
            return "low";
        }
        return "ok";
    }

    statusLabel(status) {
        return { ok: this.t.inStock, low: this.t.lowTab, out: this.t.outTab }[status];
    }

    get tabs() {
        const items = this.state.items;
        return [
            { key: "all", label: this.t.all, count: items.length },
            { key: "ok", label: this.t.inStock, count: items.filter((i) => i.status === "ok").length },
            { key: "low", label: this.t.lowTab, count: items.filter((i) => i.status === "low").length },
            { key: "out", label: this.t.outTab, count: items.filter((i) => i.status === "out").length },
            { key: "archived", label: this.t.archived, count: false },
        ];
    }

    get filtered() {
        let items = this.state.tab === "archived" ? this.state.archivedItems || [] : this.state.items;
        if (!["all", "archived"].includes(this.state.tab)) {
            items = items.filter((i) => i.status === this.state.tab);
        }
        const q = this.state.search.trim().toLowerCase();
        if (q) {
            items = items.filter((i) =>
                [i.name, i.default_code, i.barcode].some((v) => v && String(v).toLowerCase().includes(q))
            );
        }
        return items;
    }

    get pageItems() {
        return this.filtered.slice(this.state.page * PAGE, (this.state.page + 1) * PAGE);
    }

    get pager() {
        const n = this.filtered.length;
        if (!n) {
            return "";
        }
        const a = this.state.page * PAGE + 1;
        return this.t.showing(a, Math.min(n, a + PAGE - 1), n);
    }

    get pageCount() {
        return Math.max(1, Math.ceil(this.filtered.length / PAGE));
    }

    get multiWh() {
        return this.state.warehouses.length > 1;
    }

    get selectedIds() {
        return Object.keys(this.state.selected)
            .filter((k) => this.state.selected[k])
            .map(Number);
    }

    get allSelected() {
        const items = this.pageItems;
        return items.length > 0 && items.every((i) => this.state.selected[i.id]);
    }

    async setTab(key) {
        this.state.tab = key;
        this.state.page = 0;
        this.state.selected = {};
        if (key === "archived" && !this.state.archivedItems) {
            await this.loadArchived();
        }
    }

    onSearch(ev) {
        this.state.search = ev.target.value;
        this.state.page = 0;
    }

    prevPage() {
        this.state.page = Math.max(0, this.state.page - 1);
    }

    nextPage() {
        this.state.page = Math.min(this.pageCount - 1, this.state.page + 1);
    }

    toggle(id) {
        this.state.selected[id] = !this.state.selected[id];
    }

    toggleAll() {
        const all = this.allSelected;
        for (const i of this.pageItems) {
            this.state.selected[i.id] = !all;
        }
    }

    async archiveSelected() {
        const ids = this.selectedIds;
        if (!ids.length) {
            return;
        }
        const items = (this.state.tab === "archived" ? this.state.archivedItems : this.state.items).filter((i) => ids.includes(i.id));
        const tmpl = [...new Set(items.map((i) => i.product_tmpl_id[0]))];
        const method = this.state.tab === "archived" ? "action_unarchive" : "action_archive";
        await this.orm.call("product.template", method, [tmpl]);
        await this.loadItems();
    }

    openItem(item) {
        return this.action.doAction({
            type: "ir.actions.act_window",
            // tag of this page: the tiles bar keeps its tile active (and no app menus) on the opened form
            tag: PAGE_TAG,
            res_model: "product.template",
            res_id: item.product_tmpl_id[0],
            views: [[false, "form"]],
        });
    }

    createItem() {
        return this.action.doAction({
            type: "ir.actions.act_window",
            // tag of this page: the tiles bar keeps its tile active (and no app menus) on the opened form
            tag: PAGE_TAG,
            res_model: "product.template",
            views: [[false, "form"]],
            context: { default_type: "consu", default_is_storable: true },
        });
    }

    importItems() {
        return this.action.doAction({
            type: "ir.actions.client",
            tag: "import",
            params: { model: "product.template", context: { default_type: "consu", default_is_storable: true } },
        });
    }

    openCounts() {
        return this.openSection("count");
    }

    async reload() {
        if (this.state.section === "items") {
            await this.loadItems();
        } else {
            await this.showSection(this.state.section);
        }
    }

    fmt(v) {
        return (v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    fmtQty(v) {
        return (v || 0).toLocaleString("en-US", { maximumFractionDigits: 3 });
    }
}

registry.category("actions").add("20_475_inventory_dashboard", Odo20Inventory);

// "Inventory" tile of the odo20 backend theme: takes the place of its Inventory Overview tile
registry.category("odo20_theme_extra_tiles").add("inventory", {
    sequence: 45,
    name: { ar: "المخزون", en: "Inventory" },
    subtitle: { ar: "الأصناف والمستودعات والعمليات", en: "Items, warehouses and operations" },
    icon: "inventory_2",
    color: "#F08C00",
    action: "20_475_inventory_dashboard.action_inventory",
    tag: "20_475_inventory_dashboard",
    replaces: "stock.stock_picking_type_action",
    replacesNames: ["Inventory", "المخزون"],
    ownMenu: true,
});
