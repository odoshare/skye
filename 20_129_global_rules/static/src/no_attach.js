/** @odoo-module **/
// No attaching files in chat / messages: the composer has no attach button, pasted files are not uploaded
// (the drop zone is hidden by global_rules.scss; Odoo then ignores the dropped file).
import { patch } from "@web/core/utils/patch";
import { Composer } from "@mail/core/common/composer";

patch(Composer.prototype, {
    get allowUpload() {
        return false;
    },
    onDropFile() {},
});
