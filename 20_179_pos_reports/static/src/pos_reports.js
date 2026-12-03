/** 20_179_pos_reports: "Reports" in the menu (☰) of the register.
 *  A window: the period (open session / today / from - to) and five reports of THIS point of sale, printed as
 *  receipts on the register printer (Odoo's printWithFallback: receipt printer, otherwise the browser print).
 *  The data is read with the user's own rights (the permissions of 20_176 apply on the server). */
import { Component, proxy, useProps, t } from "@odoo/owl";
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { Dialog } from "@web/core/dialog/dialog";
import { AlertDialog } from "@web/core/confirmation_dialog/confirmation_dialog";
import { serializeDateTime } from "@web/core/l10n/dates";
import { PosStore } from "@point_of_sale/app/services/pos_store";
import { BurgerMenuDialog } from "@point_of_sale/app/components/navbar/burger_menu/burger_menu_dialog";

const { DateTime } = luxon;

const isAr = () => (user.lang || "").startsWith("ar");
const T = (ar, en) => (isAr() ? ar : en);
const DONE = ["paid", "done", "invoiced"];

export class Odo20PosReportsDialog extends Component {
    static template = "20_179_pos_reports.ReportsDialog";
    static components = { Dialog };
    props = useProps({
        pos: t.object(),
        close: t.function(),
    });

    setup() {
        this.pos = this.props.pos;
        const today = DateTime.now().toISODate();
        this.state = proxy({ period: "session", from: today, to: today, busy: false });
    }

    get T() {
        return T;
    }

    get periods() {
        return [
            { key: "session", label: T("الجلسة الحالية", "Current session"), icon: "schedule" },
            { key: "today", label: T("اليوم", "Today"), icon: "today" },
            { key: "range", label: T("من تاريخ إلى تاريخ", "From - to"), icon: "calendar_today" },
        ];
    }

    get reports() {
        return [
            { key: "summary", label: T("التقرير الشامل", "Comprehensive report"), icon: "receipt_long", primary: true },
            { key: "products", label: T("مبيعات الأصناف", "Product sales"), icon: "inventory_2" },
            { key: "categories", label: T("المبيعات حسب الفئة", "Sales by category"), icon: "label" },
            { key: "refunds", label: T("المرتجعات", "Returns"), icon: "undo" },
            { key: "cashiers", label: T("مبيعات كل كاشير", "Sales by cashier"), icon: "badge" },
        ];
    }

    // ---------- period ----------
    periodDomain() {
        const cfg = this.pos.config.id;
        if (this.state.period === "session") {
            return [["session_id", "=", this.pos.session.id]];
        }
        let start, end;
        if (this.state.period === "today") {
            start = DateTime.now().startOf("day");
            end = DateTime.now().endOf("day");
        } else {
            start = DateTime.fromISO(this.state.from).startOf("day");
            end = DateTime.fromISO(this.state.to || this.state.from).endOf("day");
        }
        return [
            ["config_id", "=", cfg],
            ["date_order", ">=", serializeDateTime(start)],
            ["date_order", "<=", serializeDateTime(end)],
        ];
    }

    periodLabel() {
        if (this.state.period === "session") {
            return `${T("الجلسة", "Session")}: ${this.pos.session.name || ""}`;
        }
        if (this.state.period === "today") {
            return `${T("اليوم", "Today")}: ${DateTime.now().toFormat("yyyy-MM-dd")}`;
        }
        return `${T("من", "From")} ${this.state.from} ${T("إلى", "to")} ${this.state.to || this.state.from}`;
    }

    // ---------- data ----------
    async call(model, method, args, kwargs = {}) {
        return await this.pos.data.call(model, method, args, kwargs);
    }

    async loadOrders() {
        const domain = [...this.periodDomain(), ["state", "in", DONE]];
        return await this.call("pos.order", "search_read", [domain], {
            fields: ["name", "pos_reference", "date_order", "amount_total", "amount_tax", "user_id", "session_id", "is_refund"],
            order: "date_order asc",
        });
    }

    async loadLines(orderIds) {
        if (!orderIds.length) {
            return [];
        }
        return await this.call("pos.order.line", "search_read", [[["order_id", "in", orderIds]]], {
            fields: ["order_id", "product_id", "qty", "price_unit", "discount", "price_subtotal", "price_subtotal_incl"],
        });
    }

    money(v) {
        return this.pos.formatCurrency(v || 0);
    }

    qty(v) {
        return Number.isInteger(v) ? String(v) : (Math.round(v * 100) / 100).toString();
    }

    // ---------- reports ----------
    async buildSummary(orders) {
        const sales = orders.filter((o) => !(o.is_refund || o.amount_total < 0));
        const refunds = orders.filter((o) => o.is_refund || o.amount_total < 0);
        const sum = (list, f) => list.reduce((a, o) => a + (o[f] || 0), 0);
        const ids = orders.map((o) => o.id);
        const lines = await this.loadLines(ids);
        const discount = lines.reduce((a, l) => a + (l.qty > 0 ? (l.qty * l.price_unit * (l.discount || 0)) / 100 : 0), 0);

        // payments by method
        const payments = ids.length
            ? await this.call("pos.payment", "search_read", [[["pos_order_id", "in", ids]]], {
                  fields: ["amount", "payment_method_id"],
              })
            : [];
        const methodIds = [...new Set(payments.map((p) => p.payment_method_id && p.payment_method_id[0]).filter(Boolean))];
        const methods = methodIds.length
            ? await this.call("pos.payment.method", "read", [methodIds, ["name", "type"]])
            : [];
        const byMethod = new Map();
        for (const p of payments) {
            const id = p.payment_method_id && p.payment_method_id[0];
            byMethod.set(id, (byMethod.get(id) || 0) + p.amount);
        }
        const typeLabel = (m) =>
            m.type === "cash" ? T("نقدي", "Cash") : m.type === "pay_later" ? T("آجل", "Customer account") : T("بنك / شبكة", "Bank / card");
        const methodRows = methods.map((m) => ({ label: `${m.name} (${typeLabel(m)})`, value: this.money(byMethod.get(m.id)) }));
        const cashPaid = methods.filter((m) => m.type === "cash").reduce((a, m) => a + (byMethod.get(m.id) || 0), 0);
        const bankPaid = methods.filter((m) => m.type === "bank").reduce((a, m) => a + (byMethod.get(m.id) || 0), 0);
        const laterPaid = methods.filter((m) => m.type === "pay_later").reduce((a, m) => a + (byMethod.get(m.id) || 0), 0);

        // sessions of the period: opening cash and cash in / out
        const sessionIds =
            this.state.period === "session"
                ? [this.pos.session.id]
                : [...new Set(orders.map((o) => o.session_id && o.session_id[0]).filter(Boolean))];
        // Odoo's own closing data of each session (the same figures as "Close the register"): opening cash,
        // expected cash, and the cash in / out moves (payment reference "<session>-in-..." / "<session>-out-...")
        let opening = 0;
        let cashIn = 0;
        let cashOut = 0;
        let odooExpected = 0;
        let closingRead = 0;
        for (const sid of sessionIds) {
            try {
                const [session] = await this.call("pos.session", "read", [[sid], ["name"]]);
                const data = await this.call("pos.session", "get_closing_control_data", [[sid]]);
                const cash = (data && data.default_cash_details) || {};
                odooExpected += cash.amount || 0;
                closingRead += 1;
                const prefix = `${session.name}-`;
                for (const m of cash.moves || []) {
                    const ref = m.name || "";
                    if (ref.startsWith(prefix + "in-") || ref.startsWith(prefix + "out-")) {
                        if (m.amount > 0) {
                            cashIn += m.amount;
                        } else {
                            cashOut += m.amount;
                        }
                    }
                }
            } catch (error) {
                console.warn("20_179_pos_reports: closing data not read", sid, error);
            }
        }
        // Odoo's expected cash of a session = its opening cash (start balance + opening correction) + all its cash
        // payments + cash in / out, so the opening cash is what remains once those are taken away
        if (closingRead) {
            let sessionCash = 0;
            try {
                const cashPays = await this.call(
                    "pos.payment",
                    "search_read",
                    [[["session_id", "in", sessionIds], ["payment_method_id.type", "=", "cash"]]],
                    { fields: ["amount"] }
                );
                sessionCash = cashPays.reduce((a, p) => a + p.amount, 0);
            } catch {
                sessionCash = cashPaid;
            }
            opening = odooExpected - sessionCash - cashIn - cashOut;
        }
        const expected = opening + cashPaid + cashIn + cashOut;
        const net = sum(orders, "amount_total");
        const tax = sum(orders, "amount_tax");
        return {
            sections: [
                {
                    title: T("المبيعات", "Sales"),
                    rows: [
                        { label: T("عدد الطلبات", "Orders"), value: String(sales.length) },
                        { label: T("إجمالي المبيعات", "Total sales"), value: this.money(sum(sales, "amount_total")) },
                        { label: T("المرتجعات", "Returns") + ` (${refunds.length})`, value: this.money(sum(refunds, "amount_total")) },
                        { label: T("الخصومات", "Discounts"), value: this.money(discount) },
                        { label: T("صافي المبيعات", "Net sales"), value: this.money(net), bold: true },
                        { label: T("الضريبة", "Tax"), value: this.money(tax) },
                        { label: T("الصافي بدون ضريبة", "Net excluding tax"), value: this.money(net - tax) },
                        {
                            label: T("متوسط الطلب", "Average order"),
                            value: this.money(sales.length ? sum(sales, "amount_total") / sales.length : 0),
                        },
                    ],
                },
                {
                    title: T("المدفوعات", "Payments"),
                    rows: [
                        ...methodRows,
                        { label: T("إجمالي النقدي", "Total cash"), value: this.money(cashPaid), bold: true },
                        { label: T("إجمالي البنك / الشبكة", "Total bank / card"), value: this.money(bankPaid), bold: true },
                        ...(laterPaid ? [{ label: T("إجمالي الآجل", "Total customer account"), value: this.money(laterPaid), bold: true }] : []),
                    ],
                },
                {
                    title: T("النقدية في الدرج", "Cash in the drawer"),
                    rows: [
                        { label: T("الرصيد الافتتاحي", "Opening cash"), value: this.money(opening) },
                        { label: T("المبيعات النقدية", "Cash payments"), value: this.money(cashPaid) },
                        { label: T("إدخال نقدية", "Cash in"), value: this.money(cashIn) },
                        { label: T("سحب نقدية", "Cash out"), value: this.money(cashOut) },
                        { label: T("النقدية المتوقعة", "Expected cash"), value: this.money(expected), bold: true },
                    ],
                },
            ],
        };
    }

    async buildProducts(orders, byCategory = false) {
        const lines = await this.loadLines(orders.map((o) => o.id));
        const groups = new Map();
        let catOf = null;
        if (byCategory) {
            const productIds = [...new Set(lines.map((l) => l.product_id && l.product_id[0]).filter(Boolean))];
            const products = productIds.length
                ? await this.call("product.product", "read", [productIds, ["pos_categ_ids"]])
                : [];
            const catIds = [...new Set(products.flatMap((p) => (p.pos_categ_ids || []).slice(0, 1)))];
            const cats = catIds.length ? await this.call("pos.category", "read", [catIds, ["name"]]) : [];
            const catName = new Map(cats.map((c) => [c.id, c.name]));
            const prodCat = new Map(products.map((p) => [p.id, (p.pos_categ_ids || [])[0]]));
            catOf = (pid) => catName.get(prodCat.get(pid)) || T("بدون فئة", "No category");
        }
        for (const l of lines) {
            const pid = l.product_id && l.product_id[0];
            const key = byCategory ? catOf(pid) : (l.product_id && l.product_id[1]) || "-";
            const g = groups.get(key) || { name: key, qty: 0, amount: 0 };
            g.qty += l.qty;
            g.amount += l.price_subtotal_incl;
            groups.set(key, g);
        }
        const rows = [...groups.values()].sort((a, b) => b.amount - a.amount);
        const total = rows.reduce((a, r) => a + r.amount, 0);
        return {
            sections: [
                {
                    table: {
                        head: [byCategory ? T("الفئة", "Category") : T("الصنف", "Product"), T("الكمية", "Qty"), T("المبلغ", "Amount")],
                        rows: rows.map((r) => [r.name, this.qty(r.qty), this.money(r.amount)]),
                    },
                    rows: [{ label: T("الإجمالي", "Total"), value: this.money(total), bold: true }],
                },
            ],
            empty: !rows.length,
        };
    }

    async buildRefunds(orders) {
        const refunds = orders.filter((o) => o.is_refund || o.amount_total < 0);
        const total = refunds.reduce((a, o) => a + o.amount_total, 0);
        return {
            sections: [
                {
                    table: {
                        head: [T("الطلب", "Order"), T("الوقت", "Time"), T("المبلغ", "Amount")],
                        rows: refunds.map((o) => [
                            o.pos_reference || o.name,
                            DateTime.fromSQL(o.date_order, { zone: "utc" }).toLocal().toFormat("MM-dd HH:mm"),
                            this.money(o.amount_total),
                        ]),
                    },
                    rows: [
                        { label: T("عدد المرتجعات", "Returns"), value: String(refunds.length) },
                        { label: T("إجمالي المرتجعات", "Total returns"), value: this.money(total), bold: true },
                    ],
                },
            ],
            empty: !refunds.length,
        };
    }

    async buildCashiers(orders) {
        const groups = new Map();
        for (const o of orders) {
            const name = (o.user_id && o.user_id[1]) || "-";
            const g = groups.get(name) || { name, count: 0, sales: 0, refunds: 0 };
            if (o.is_refund || o.amount_total < 0) {
                g.refunds += o.amount_total;
            } else {
                g.count += 1;
                g.sales += o.amount_total;
            }
            groups.set(name, g);
        }
        const list = [...groups.values()].sort((a, b) => b.sales - a.sales);
        return {
            sections: list.map((g) => ({
                title: g.name,
                rows: [
                    { label: T("عدد الطلبات", "Orders"), value: String(g.count) },
                    { label: T("المبيعات", "Sales"), value: this.money(g.sales) },
                    { label: T("المرتجعات", "Returns"), value: this.money(g.refunds) },
                    { label: T("الصافي", "Net"), value: this.money(g.sales + g.refunds), bold: true },
                ],
            })),
            empty: !list.length,
        };
    }

    // ---------- print ----------
    async print(report) {
        if (this.state.busy) {
            return;
        }
        if (this.state.period === "range" && (!this.state.from || (this.state.to && this.state.to < this.state.from))) {
            this.pos.dialog.add(AlertDialog, { body: T("تأكد من التاريخين.", "Check the two dates.") });
            return;
        }
        this.state.busy = report.key;
        try {
            const orders = await this.loadOrders();
            let body;
            if (report.key === "summary") {
                body = await this.buildSummary(orders);
            } else if (report.key === "products") {
                body = await this.buildProducts(orders, false);
            } else if (report.key === "categories") {
                body = await this.buildProducts(orders, true);
            } else if (report.key === "refunds") {
                body = await this.buildRefunds(orders);
            } else {
                body = await this.buildCashiers(orders);
            }
            const company = this.pos.company || {};
            const data = {
                dir: isAr() ? "rtl" : "ltr",
                title: report.label,
                period: this.periodLabel(),
                config: this.pos.config.name,
                company: company.name || "",
                printed: `${T("طُبع في", "Printed")}: ${DateTime.now().toFormat("yyyy-MM-dd HH:mm")}`,
                user: `${T("بواسطة", "By")}: ${user.name || ""}`,
                emptyText: T("لا توجد بيانات في هذه الفترة.", "No data in this period."),
                sections: body.sections,
                empty: !!body.empty,
            };
            const tp = this.pos.ticketPrinter;
            const iframe = await tp.generateIframe("20_179_pos_reports.Receipt", data);
            await tp.printWithFallback({ iframe, webFallback: true });
        } catch (error) {
            console.error("20_179_pos_reports", error);
            this.pos.dialog.add(AlertDialog, {
                body: T("تعذّر إعداد التقرير. تأكد من الاتصال وحاول مرة أخرى.", "The report could not be prepared. Check the connection and try again."),
            });
        } finally {
            this.state.busy = false;
        }
    }
}

patch(PosStore.prototype, {
    odo20OpenReports() {
        this.dialog.add(Odo20PosReportsDialog, { pos: this });
    },
});

patch(BurgerMenuDialog.prototype, {
    get odo20ReportsLabel() {
        return T("التقارير", "Reports");
    },
});
