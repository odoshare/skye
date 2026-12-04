/** @odoo-module **/
/*
 * "More" menu of the invoice (header, last button, just before the status bar): the tabs "Journal Items" and
 * "Other Info" are taken out of the tabs of the invoice (invoice_form.scss) and opened from here. Choosing one opens
 * its tab (its title shows while it is open); "Invoice Lines" brings back the lines.
 * Owl 3 (Odoo 20): useProps, signal.ref(), Dropdown with the toggler as default slot and the items in "content".
 */
import { Component, signal, useProps } from "@odoo/owl";
import { Dropdown } from "@web/core/dropdown/dropdown";
import { DropdownItem } from "@web/core/dropdown/dropdown_item";
import { registry } from "@web/core/registry";
import { user } from "@web/core/user";
import { standardWidgetProps } from "@web/views/widgets/standard_widget_props";

// tabs of the invoice form moved into the menu (name of the page in account.view_move_form)
// (Wael 2026-12-04: the tab titles are hidden; the lines are brought back from here too)
const PAGES = ["invoice_tab", "aml_tab", "other_info"];

export class Odo20InvoiceMore extends Component {
    static template = "20_134_invoice_form.InvoiceMore";
    static components = { Dropdown, DropdownItem };
    props = useProps({ ...standardWidgetProps });

    setup() {
        this.root = signal.ref();
        const lang = user.lang || "";
        this.label = lang.startsWith("ar") ? "المزيد" : "More";
    }

    links() {
        const form = this.root() && this.root().closest(".o_form_view");
        if (!form) {
            return [];
        }
        const result = [];
        for (const name of PAGES) {
            const link = form.querySelector(`.o_notebook .nav-link[name="${name}"]`);
            if (link && !link.classList.contains("active")) {
                result.push({ name, label: link.textContent.trim(), link });
            }
        }
        return result;
    }

    get items() {
        return this.links();
    }

    open(item) {
        item.link.click();
        const sheet = item.link.closest(".o_notebook");
        if (sheet) {
            sheet.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }
}

registry.category("view_widgets").add("odo20_invoice_more", { component: Odo20InvoiceMore });
