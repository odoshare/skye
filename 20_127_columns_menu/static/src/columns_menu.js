/*
 * Skye columns menu (20_127_columns_menu): the column chooser of the lists ("View" / "عرض") is in the control
 * panel, after the pager arrows and before the view switcher (List / Cards), on every list screen. The list renderer
 * of the screen registers itself on its search model; the menu shows its optional columns (and property groups) and
 * toggles them with the renderer's own methods, so the choices are saved as usual. The chooser of the table header is
 * hidden for these lists (columns_menu.scss); lists inside forms (one2many / many2many) keep it, with the word
 * "View" / "عرض" instead of the icon. Owl 3 (Odoo 20).
 */
import { Component, onMounted, onWillUnmount } from "@odoo/owl";
import { CheckBox } from "@web/core/checkbox/checkbox";
import { Dropdown } from "@web/core/dropdown/dropdown";
import { DropdownItem } from "@web/core/dropdown/dropdown_item";
import { user } from "@web/core/user";
import { useBus } from "@web/core/utils/hooks";
import { patch } from "@web/core/utils/patch";
import { render } from "@web/owl2/utils";
import { ControlPanel } from "@web/search/control_panel/control_panel";
import { ListRenderer } from "@web/views/list/list_renderer";

const RENDERERS = new WeakMap(); // search model -> list renderer of the screen
const EVENT = "ODO20-LIST-COLUMNS";

patch(ListRenderer.prototype, {
    setup() {
        super.setup(...arguments);
        const sm = this.env.searchModel;
        if (sm && this.env.config && this.env.config.viewType === "list" && !this.env.config.isX2Many && !this.props.nestedKeyOptionalFieldsData) {
            RENDERERS.set(sm, this);
            sm.trigger(EVENT);
            // and once mounted: the menu may have started listening only after the first event
            onMounted(() => {
                if (RENDERERS.get(sm) === this) {
                    sm.trigger(EVENT);
                }
            });
            onWillUnmount(() => {
                if (RENDERERS.get(sm) === this) {
                    RENDERERS.delete(sm);
                }
            });
        }
    },
});

export class Odo20ColumnsMenu extends Component {
    static template = "20_127_columns_menu.ColumnsMenu";
    static components = { Dropdown, DropdownItem, CheckBox };

    setup() {
        this.label = (user.lang || "").startsWith("ar") ? "عرض" : "View";
        if (this.env.searchModel) {
            useBus(this.env.searchModel, EVENT, () => render(this));
            // useBus listens from mount on: a renderer registered before (while this menu was being set up) is
            // shown now
            onMounted(() => {
                if (this.renderer) {
                    render(this);
                }
            });
        }
    }
    get renderer() {
        return this.env.searchModel ? RENDERERS.get(this.env.searchModel) : null;
    }
    get groups() {
        const r = this.renderer;
        return r && r.displayOptionalFields ? r.optionalFieldGroups : [];
    }
    async toggleField(name) {
        await this.renderer.toggleOptionalField(name);
        render(this);
    }
    async toggleGroup(id) {
        await this.renderer.toggleOptionalFieldGroup(id);
        render(this);
    }
}

ControlPanel.components = { ...ControlPanel.components, Odo20ColumnsMenu };
patch(ControlPanel.prototype, {
    get odo20ColumnsMenu() {
        return !!(this.env.config && this.env.config.viewType === "list" && this.env.searchModel);
    },
});
