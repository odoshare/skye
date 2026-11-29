/** 20_002_permissions: the "Enable permissions" switch of the user page saves the user at once, so that the
 *  permissions ticked automatically on the server (every permission of every tab) are shown immediately, without
 *  pressing Save first. */
import { registry } from "@web/core/registry";
import { BooleanToggleField, booleanToggleField } from "@web/views/fields/boolean_toggle/boolean_toggle_field";

export class Odo20PermToggleField extends BooleanToggleField {
    async onChange(newValue) {
        await super.onChange(newValue);
        if (newValue) {
            await this.props.record.save();
        }
    }
}

registry.category("fields").add("odo20_perm_toggle", { ...booleanToggleField, component: Odo20PermToggleField });
