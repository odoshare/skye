/** @odoo-module **/
/*
 * No duplicate names (customers / vendors, products, accounts), two levels:
 *   1. the same name, same letters (capitals and outer spaces aside): refused. Here a dialog shows the record there
 *      already, with «استخدام» to open / pick it; the server refuses it anyway (data/rules.xml).
 *   2. the same name but for a hamza, a ta marbuta / ha, an alef maqsura / ya, diacritics or spaces: a dialog
 *      «اسم شبيه موجود» shows the names there already: «استخدام» (open / pick that one), «إكمال الإنشاء» or «رجوع».
 * Checked when a record of these models is saved with a new or changed name (every screen and "Create and edit"
 * dialog), and on «إنشاء "..."» of the drop-down lists.
 */
import { Component, t, useProps } from "@odoo/owl";
import { Dialog } from "@web/core/dialog/dialog";
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
import { useService } from "@web/core/utils/hooks";
import { Record } from "@web/model/relational_model/record";
import { Many2One } from "@web/views/fields/many2one/many2one";

const CHECKED = new Set(["res.partner", "product.template", "product.product", "account.account"]);
const DIAC = "ًٌٍَُِّْـ";
const NORM = { "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ئ": "ي", "ؤ": "و", "ة": "ه" };

/** the same rules as x_odo20_dkey (data/rules.xml) */
export function dupKey(text) {
    let out = "";
    for (const ch of String(text || "").toLowerCase()) {
        if (DIAC.includes(ch) || /\s/.test(ch)) {
            continue;
        }
        out += NORM[ch] || ch;
    }
    return out;
}

function tx() {
    const ar = (user.lang || "").startsWith("ar");
    return ar
        ? {
              titleExact: "الاسم موجود بالفعل",
              titleSimilar: "يوجد اسم مشابه",
              msgExact: (n) => `الاسم «${n}» موجود بالفعل، ولا يمكن تكراره. يمكنك استخدام السجل الموجود:`,
              msgSimilar: (n) => `الاسم الذي تحاول إنشاءه «${n}» مشابه للأسماء التالية. هل تريد إكمال الإنشاء أم استخدام أحدها؟`,
              use: "استخدام",
              cont: "إكمال الإنشاء",
              back: "رجوع",
              archived: "(مؤرشف)",
          }
        : {
              titleExact: "This name already exists",
              titleSimilar: "A similar name exists",
              msgExact: (n) => `The name "${n}" already exists and cannot be repeated. You can use the existing one:`,
              msgSimilar: (n) => `The name you are creating, "${n}", is similar to these. Continue, or use one of them?`,
              use: "Use",
              cont: "Continue creating",
              back: "Back",
              archived: "(archived)",
          };
}

export class Odo20DupDialog extends Component {
    static template = "20_137_no_duplicates.DupDialog";
    static components = { Dialog };
    props = useProps({
        close: t.function(),
        title: t.string(),
        message: t.string(),
        matches: t.array(),
        exact: t.boolean(),
        useText: t.string(),
        continueText: t.string(),
        backText: t.string(),
        archivedText: t.string(),
        onChoose: t.function(),
    });
    choose(what) {
        this.props.onChoose(what);
        this.props.close();
    }
}

/** the records of `model` with the same (exact) or a similar name; null when there is nothing to check */
async function findMatches(orm, model, name, { resId = false, isContact = false } = {}) {
    const clean = String(name || "").trim();
    const key = dupKey(clean);
    if (!CHECKED.has(model) || !key || isContact) {
        return null;
    }
    const domain = [["x_odo20_dkey", "ilike", `|${key}|`]];
    if (resId) {
        domain.push(["id", "!=", resId]);
    }
    if (model === "res.partner") {
        domain.push(["parent_id", "=", false], ["user_ids", "=", false]);
    }
    const found = await orm.searchRead(model, domain, ["display_name", "name", "active"], {
        limit: 5,
        context: { active_test: false },
    });
    if (!found.length) {
        return null;
    }
    const lower = clean.toLowerCase();
    const exact = found.filter((r) => String(r.name || "").trim().toLowerCase() === lower);
    return exact.length ? { exact: true, matches: exact } : { exact: false, matches: found };
}

/** the dialog; resolves to a match (use it), "continue" or "back" */
function askDup(dialog, name, result) {
    const t = tx();
    return new Promise((resolve) => {
        dialog.add(
            Odo20DupDialog,
            {
                title: result.exact ? t.titleExact : t.titleSimilar,
                message: result.exact ? t.msgExact(name.trim()) : t.msgSimilar(name.trim()),
                matches: result.matches,
                exact: result.exact,
                useText: t.use,
                continueText: t.cont,
                backText: t.back,
                archivedText: t.archived,
                onChoose: resolve,
            },
            { onClose: () => resolve("back") }
        );
    });
}

// saving a record (screens and "Create and edit" dialogs)
patch(Record.prototype, {
    async save(options) {
        const model = this.model;
        if (
            model &&
            model.root === this &&
            CHECKED.has(this.resModel) &&
            !this._odo20DupChecked &&
            (this.isNew || (this._changes && "name" in this._changes)) &&
            model.orm &&
            model.dialog
        ) {
            const result = await findMatches(model.orm, this.resModel, this.data.name, {
                resId: this.resId,
                isContact: this.resModel === "res.partner" && !!this.data.parent_id,
            });
            if (result) {
                const choice = await askDup(model.dialog, String(this.data.name), result);
                if (choice === "back") {
                    return false;
                }
                if (choice !== "continue") {
                    // open the one there already (the new / changed one is dropped)
                    await this.discard();
                    await model.load({ resId: choice.id, resIds: [choice.id] });
                    return false;
                }
                this._odo20DupChecked = true;
                try {
                    return await super.save(...arguments);
                } finally {
                    this._odo20DupChecked = false;
                }
            }
        }
        return super.save(...arguments);
    },
});

// «إنشاء "..."» in the drop-down lists
patch(Many2One.prototype, {
    setup() {
        super.setup(...arguments);
        this.odo20Dialog = useService("dialog");
    },
    async quickCreate(name) {
        const result = await findMatches(this.orm, this.props.relation, name);
        if (result) {
            const choice = await askDup(this.odo20Dialog, String(name), result);
            if (choice === "back") {
                return;
            }
            if (choice !== "continue") {
                return this.update({ id: choice.id, display_name: choice.display_name });
            }
        }
        return super.quickCreate(...arguments);
    },
});
