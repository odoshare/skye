/** 20_178_pos_print_options: the print window of the register.
 *  1. "طباعة إيصال مبسّط": Odoo's full receipt of the register (that is the simplified tax invoice).
 *  2. "طباعة فاتورة ضريبية A4": invoices the order when it is not invoiced yet, then downloads the invoice PDF.
 *  Odoo's "Simplified Receipt" (no lines) is not offered; the gift receipt stays when it is enabled. */
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { PrintPopup } from "@point_of_sale/app/components/popups/print_popup/print_popup";
import { useTrackedAsync } from "@point_of_sale/app/hooks/hooks";
import { AlertDialog } from "@web/core/confirmation_dialog/confirmation_dialog";

const isAr = () => (user.lang || "").startsWith("ar");
const T = (ar, en) => (isAr() ? ar : en);

patch(PrintPopup.prototype, {
    setup() {
        this.odo20A4 = useTrackedAsync(() => this.odo20PrintA4());
        super.setup(...arguments);
    },

    get printList() {
        const list = super.printList;
        const receipt = list.find((item) => item.icon === "print");
        const gift = list.filter((item) => item.icon === "card_giftcard");
        const result = [];
        if (receipt) {
            result.push({ ...receipt, label: T("طباعة إيصال مبسّط", "Print simplified receipt") });
        }
        result.push({
            label: T("طباعة فاتورة ضريبية A4", "Print A4 tax invoice"),
            method: () => this.odo20A4.call(),
            status: this.odo20A4.status,
            icon: "picture_as_pdf",
            isPrimary: false,
        });
        return result.concat(gift);
    },

    /** The invoice PDF in Skye's design (20_202_invoice_layout), chosen like the "Print" button of the invoice:
     *  Invoice 1 R, Invoice 1 L, or Odoo's "Invoices" when the design replaces the standard prints.
     *  Without that module: Odoo's invoice PDF. */
    async odo20DownloadInvoice(order) {
        const [rec] = await this.pos.data.call("pos.order", "read", [[order.id], ["account_move"]]);
        const moveRef = rec && rec.account_move;
        const moveId = Array.isArray(moveRef) ? moveRef[0] : moveRef && typeof moveRef === "object" ? moveRef.id : moveRef;
        if (moveId) {
            try {
                const [move] = await this.pos.data.call("account.move", "read", [[moveId], ["x_odo20_print_1_std", "x_odo20_print_1_ltr"]]);
                const report = move.x_odo20_print_1_std
                    ? "account.account_invoices"
                    : move.x_odo20_print_1_ltr
                      ? "20_202_invoice_layout.action_report_invoice_zatca_l"
                      : "20_202_invoice_layout.action_report_invoice_zatca";
                await this.pos.env.services.report.doAction(report, [moveId]);
                return;
            } catch (error) {
                console.warn("20_178_pos_print_options: Skye invoice design not available, Odoo's PDF is used", error);
            }
        }
        const action = await this.pos.data.call("pos.order", "action_invoice_download_pdf", [order.id]);
        await this.pos.action.doAction(action);
    },

    async odo20PrintA4() {
        const order = this.order;
        const alert = (body) => this.pos.dialog.add(AlertDialog, { title: T("فاتورة ضريبية A4", "A4 tax invoice"), body });
        if (!order || typeof order.id !== "number") {
            alert(T("لم يُحفظ الطلب بعد. أكمل الدفع أولًا.", "The order is not saved yet. Complete the payment first."));
            return;
        }
        try {
            if (!order.is_singly_invoiced) {
                if (!order.getPartner()) {
                    alert(T("اختر عميلًا للطلب أولًا لإصدار الفاتورة.", "Choose a customer for the order first to issue the invoice."));
                    return;
                }
                await this.pos.data.call("pos.order", "action_pos_order_invoice", [order.id]);
                await this.pos.data.loadServerOrders([["id", "=", order.id]]);
            }
            await this.odo20DownloadInvoice(order);
        } catch (error) {
            console.error("20_178_pos_print_options: A4 invoice", error);
            alert(T("تعذّر إصدار الفاتورة الضريبية أو تنزيلها.", "The tax invoice could not be issued or downloaded."));
        }
    },
});
