/** 20_180_pos_discounts: the discount buttons of the register (chosen per point of sale in the settings).
 *  before_pc  : % before tax        -> Odoo's global discount in % (a % is the same before or after tax)
 *  before_amt : amount before tax   -> turned into the amount including tax (x total incl / total excl), then
 *                                      Odoo's fixed global discount (on the total including tax)
 *  total_pc   : % on the total      -> Odoo's global discount in %
 *  total_amt  : amount on the total -> Odoo's fixed global discount
 *  The discount lines are made per tax by Odoo (pos_discount): the tax is reduced with the discount. */
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { ControlButtons } from "@point_of_sale/app/screens/product_screen/control_buttons/control_buttons";
import { NumberPopup } from "@point_of_sale/app/components/popups/number_popup/number_popup";
import { AlertDialog } from "@web/core/confirmation_dialog/confirmation_dialog";
import { PosStore } from "@point_of_sale/app/services/pos_store";
import { rpc } from "@web/core/network/rpc";
import { proxy } from "@odoo/owl";

const isAr = () => (user.lang || "").startsWith("ar");
const T = (ar, en) => (isAr() ? ar : en);

const KINDS = [
    { key: "before_pc", field: "x_odo20_disc_before_pc", icon: "percent", type: "percent",
      ar: "خصم % قبل الضريبة", en: "Discount % before tax" },
    { key: "before_amt", field: "x_odo20_disc_before_amt", icon: "sell", type: "fixed", beforeTax: true,
      ar: "خصم بقيمة قبل الضريبة", en: "Discount amount before tax" },
    { key: "total_pc", field: "x_odo20_disc_total_pc", icon: "percent", type: "percent",
      ar: "خصم % على الإجمالي", en: "Discount % on the total" },
    { key: "total_amt", field: "x_odo20_disc_total_amt", icon: "sell", type: "fixed",
      ar: "خصم بقيمة على الإجمالي", en: "Discount amount on the total" },
];

// The 4 choices are custom fields of the point of sale: Odoo does not load them in the register, they are read at start.
const shown = proxy({});

patch(PosStore.prototype, {
    async afterProcessServerData() {
        const result = await super.afterProcessServerData(...arguments);
        try {
            const [config] = await rpc("/web/dataset/call_kw/pos.config/read", {
                model: "pos.config", method: "read", args: [[this.config.id], KINDS.map((k) => k.field)], kwargs: {},
            });
            for (const k of KINDS) {
                shown[k.field] = !!(config && config[k.field]);
            }
        } catch (error) {
            console.error("20_180_pos_discounts: discount buttons not read", error);
        }
        return result;
    },
});

patch(ControlButtons.prototype, {
    get odo20DiscountKinds() {
        return KINDS.filter((k) => shown[k.field]).map((k) => ({ ...k, label: T(k.ar, k.en) }));
    },

    odo20ClickDiscount(kind) {
        const percent = kind.type === "percent";
        this.dialog.add(NumberPopup, {
            title: kind.label,
            startingValue: "",
            getPayload: (num) => {
                const value = this.pos.parseValidFloat(String(num));
                this.odo20ApplyDiscount(kind, percent ? Math.max(0, Math.min(100, value)) : Math.max(0, value));
            },
            formatDisplayedValue: (value) => (percent ? `${value} %` : `${value} ${this.pos.currency.symbol}`),
        });
    },

    async odo20ApplyDiscount(kind, value) {
        const order = this.pos.getOrder();
        if (!order) {
            return;
        }
        if (kind.type === "percent") {
            return this.pos.applyDiscount(value, "percent");
        }
        let amount = value;
        if (kind.beforeTax) {
            const lines = order.getOrderlines().filter((l) => l.isGlobalDiscountApplicable());
            const excl = lines.reduce((a, l) => a + (l.priceExcl || 0), 0);
            const incl = lines.reduce((a, l) => a + (l.priceIncl || 0), 0);
            if (!excl) {
                return;
            }
            if (value > excl) {
                this.dialog.add(AlertDialog, {
                    title: kind.label,
                    body: T("قيمة الخصم أكبر من إجمالي الطلب قبل الضريبة.", "The discount is larger than the total before tax."),
                });
                return;
            }
            amount = (value * incl) / excl;
        }
        return this.pos.applyDiscount(amount, "fixed");
    },
});
