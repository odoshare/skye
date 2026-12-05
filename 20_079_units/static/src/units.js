/** @odoo-module **/
// 20_079_units: switching the units of measure on / off changes which columns the documents show (Odoo's setting
// "Units of Measure", a user group). The web client keeps the screens (views) in its cache and would show the old
// columns once more: when the units settings are saved, the caches of the web client are cleared (screens, actions).
import { rpcBus } from "@web/core/network/rpc";
import { UPDATE_METHODS } from "@web/core/orm_plugin";

rpcBus.addEventListener("RPC:RESPONSE", (ev) => {
    const { model, method } = ev.detail.data.params || {};
    if (model === "x_odo20_uom_settings" && !ev.detail.error && UPDATE_METHODS.includes(method)) {
        rpcBus.trigger("CLEAR-CACHES");
    }
});
