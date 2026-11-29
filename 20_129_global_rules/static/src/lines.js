/** @odoo-module **/
/*
 * Lines of every document (one2many lists with a product column):
 *  - no "Add a section" (create controls of display type line_section / line_subsection) and no "Catalog" button;
 *  - a click on the title of the Product or Description column adds a new line at once (as "Add a product").
 * Other lists keep Odoo's behaviour (sorting by the column).
 */
import { patch } from "@web/core/utils/patch";
import { onMounted, onPatched, onWillStart, onWillUnmount } from "@odoo/owl";
import { user } from "@web/core/user";
import { ListRenderer } from "@web/views/list/list_renderer";

const PRODUCT_COLUMNS = ["product_id", "product_template_id"];
const ADD_COLUMNS = ["product_id", "product_template_id", "name", "description", "product_and_description"];

// the names of the fields of a column (a column group, Odoo 20: e.g. "Description" = product + description)
function columnFieldNames(c) {
    if (c.type === "column_group") {
        return [c.name, ...(c.fields || []).map((f) => f.name)];
    }
    return c.type === "field" ? [c.name] : [];
}

function isSectionControl(c) {
    if (c.type !== "create") {
        return false;
    }
    const ctx = c.context || "";
    return c.name === "add_section_control" || /line_section|line_subsection/.test(ctx);
}
// permission "Add a note before the first product line" of each section (odo20_perm_* modules)
const NOTE_FIRST_GROUPS = {
    sale: "20_151_sales_permissions.g_sale_note_first",
    si: "20_201_invoice_permissions.g_si_note_first",
    purchase: "20_251_purchase_permissions.g_pur_note_first",
    pb: "20_276_bill_permissions.g_pb_note_first",
};
const noteFirst = {};

function isNoteControl(c) {
    return c.type === "create" && (c.name === "add_note_control" || /line_note/.test(c.context || ""));
}
function isCatalogControl(c) {
    const name = (c.clickParams && c.clickParams.name) || c.name || "";
    return c.type === "button" && name.startsWith("action_add_from_catalog");
}

patch(ListRenderer.prototype, {
    setup() {
        super.setup(...arguments);
        if (this.controls && this.controls.length) {
            const kept = this.controls.filter((c) => !isSectionControl(c) && !isCatalogControl(c));
            if (kept.length) {
                this.controls = kept;
            }
        }
        // document lines: "Add a note" only once the document has a product line, unless the user has the
        // permission "Add a note before the first product line" of the section of the document
        onWillStart(async () => {
            await Promise.all(
                Object.entries(NOTE_FIRST_GROUPS).map(async ([sec, group]) => {
                    if (!(sec in noteFirst)) {
                        noteFirst[sec] = await user.hasGroup(group).catch(() => false);
                    }
                })
            );
        });
        const allControls = this.controls;
        Object.defineProperty(this, "controls", {
            configurable: true,
            get: () => {
                if (!this.odo20GrIsDocLines() || this.odo20GrHasProductLine() || noteFirst[this.odo20GrSection()]) {
                    return allControls;
                }
                const shown = allControls.filter((c) => !isNoteControl(c));
                return shown.length ? shown : allControls;
            },
            set: () => {},
        });
        // titles of column groups (Odoo 20: e.g. "Description" = product + description) have no click in Odoo's
        // template (and templates derived from it, as the invoice / order lines): a listener on the title
        const bind = () => {
            this.odo20GrBindGroupTitles();
            this.odo20GrAlignAdd();
        };
        onMounted(bind);
        onPatched(bind);
        // the columns change width with the window: the "Add a product" link follows its column
        onMounted(() => {
            const table = this.tableRef && this.tableRef();
            if (table && window.ResizeObserver) {
                this.odo20GrResize = new ResizeObserver(() => this.odo20GrAlignAdd());
                this.odo20GrResize.observe(table);
            }
        });
        onWillUnmount(() => this.odo20GrResize && this.odo20GrResize.disconnect());
    },
    // document lines: "Add a product" right under the title of the Product column (then "Add a note")
    odo20GrAlignAdd() {
        const table = this.tableRef && this.tableRef();
        if (!table || !this.isX2Many || !this.odo20GrIsDocLines()) {
            return;
        }
        const td = table.querySelector(":scope > tbody .o_field_x2many_list_row_add");
        const first = td && td.querySelector(":scope > :is(a, button)");
        if (!first) {
            return;
        }
        const names = PRODUCT_COLUMNS;
        let th = [...table.querySelectorAll(":scope > thead > tr > th")].find((h) => names.includes(h.dataset.name));
        if (!th) {
            // the product inside a column group (Odoo 20: "Description" = product + description)
            const groups = (this.columns || []).filter((c) => c.type === "column_group" && columnFieldNames(c).some((n) => names.includes(n)));
            const labels = groups.map((c) => (c.label || "").trim());
            th = [...table.querySelectorAll(":scope > thead > tr > th")].find((h) => labels.includes(h.textContent.trim()));
        }
        if (!th) {
            return;
        }
        td.style.paddingInlineStart = "0px";
        const rtl = getComputedStyle(td).direction === "rtl";
        const tdBox = td.getBoundingClientRect();
        const thBox = th.getBoundingClientRect();
        const label = th.querySelector("span") || th;
        const lBox = label.getBoundingClientRect();
        const center = lBox.width ? lBox.left + lBox.width / 2 : thBox.left + thBox.width / 2;
        const fBox = first.getBoundingClientRect();
        // distance from the start edge of the row to where the link must start (its centre under the title)
        const offset = rtl ? tdBox.right - (center + fBox.width / 2) : center - fBox.width / 2 - tdBox.left;
        td.style.paddingInlineStart = `${Math.max(0, Math.round(offset))}px`;
    },
    odo20GrBindGroupTitles() {
        const table = this.tableRef && this.tableRef();
        if (!table || !this.isX2Many) {
            return;
        }
        const groups = (this.columns || []).filter((c) => c.type === "column_group" && this.odo20GrAddsFromColumn(c));
        for (const th of table.querySelectorAll(":scope > thead > tr > th")) {
            const text = th.textContent.trim();
            const column = groups.find((c) => (c.label || "").trim() === text);
            th.classList.toggle("o_odo20_gr_add", !!column);
            if (column && !th.odo20GrBound) {
                th.odo20GrBound = true;
                th.addEventListener("click", () => {
                    const col = (this.columns || []).find((c) => c.type === "column_group" && (c.label || "").trim() === th.textContent.trim());
                    if (col) {
                        this.odo20GrOnGroupTitleClick(col);
                    }
                });
            }
        }
    },
    // a list of document lines: it has a product column
    odo20GrIsDocLines() {
        return (this.props.archInfo.columns || []).some((c) => columnFieldNames(c).some((n) => PRODUCT_COLUMNS.includes(n)));
    },
    // section of the document of these lines
    odo20GrSection() {
        const parent = this.props.list._parent;
        const model = parent && parent.resModel;
        if (model === "sale.order") {
            return "sale";
        }
        if (model === "purchase.order") {
            return "purchase";
        }
        if (model === "account.move") {
            const type = parent.data.move_type || "";
            return type.startsWith("out_") ? "si" : type.startsWith("in_") ? "pb" : false;
        }
        return false;
    },
    odo20GrHasProductLine() {
        return (this.props.list.records || []).some((r) => !r.data.display_type || r.data.display_type === "product");
    },
    odo20GrLineCreate() {
        const creates = (this.controls || []).filter((c) => c.type === "create");
        return creates.find((c) => !/display_type/.test(c.context || "")) || creates[0];
    },
    odo20GrAddsFromColumn(column) {
        if (!column || !columnFieldNames(column).some((n) => ADD_COLUMNS.includes(n))) {
            return false;
        }
        if (!this.displayRowCreates || !this.odo20GrLineCreate()) {
            return false;
        }
        // document lines only: the list has a product column
        return (this.props.archInfo.columns || []).some((c) => columnFieldNames(c).some((n) => PRODUCT_COLUMNS.includes(n)));
    },
    // titles of column groups (no sorting in Odoo): only the "add a line" of the document lines
    odo20GrOnGroupTitleClick(column) {
        if (this.odo20GrAddsFromColumn(column)) {
            if (this.preventReorder) {
                this.preventReorder = false;
                return;
            }
            const { context } = this.odo20GrLineCreate();
            return this.add({ context });
        }
    },
    onClickSortColumn(column) {
        if (this.odo20GrAddsFromColumn(column)) {
            if (this.preventReorder) {
                this.preventReorder = false;
                return;
            }
            const { context } = this.odo20GrLineCreate();
            return this.add({ context });
        }
        return super.onClickSortColumn(...arguments);
    },
});
