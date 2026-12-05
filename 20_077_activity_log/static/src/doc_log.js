/*
 * Skye document activity log (20_077_activity_log): under every saved document of a model with history
 * (invoices, payments, quotations, contacts, products...), a table "Activity log": date, time, user and operation,
 * newest first, read from Odoo's own history (mail.message: creation, tracked changes such as the status or the
 * amounts, notes and messages). Refreshed after every save and every button of the form, and with its refresh
 * button; rebuilt for every record (pager).
 * Odoo 20 stores the tracked changes as readable text in the message body ("Draft → Posted (Status)").
 * The tracking of the lines of the document (journal items...) is technical and is not shown.
 * Texts follow the user's language. Owl 3 (Odoo 20).
 */
import { Component, onWillStart, proxy, t, useProps } from "@odoo/owl";
import { user } from "@web/core/user";
import { useBus, useService } from "@web/core/utils/hooks";
import { patch } from "@web/core/utils/patch";
import { FormController } from "@web/views/form/form_controller";

const TEXTS = {
    ar: { title: "سجل العمليات", date: "التاريخ", time: "الوقت", user: "المستخدم", op: "العملية", refresh: "تحديث", pdf: "تصدير PDF", printed: "تاريخ الطباعة:", by: "بواسطة:", more: "عرض المزيد", system: "النظام", empty: "لا توجد عمليات" },
    en: { title: "Activity log", date: "Date", time: "Time", user: "User", op: "Operation", refresh: "Refresh", pdf: "Export PDF", printed: "Printed on:", by: "By:", more: "Show more", system: "System", empty: "No operations" },
};
const PAGE = 30;

export class Odo20DocActivityLog extends Component {
    static template = "20_077_activity_log.Log";
    props = useProps({ record: t.object() });

    setup() {
        this.orm = useService("orm");
        this.action = useService("action");
        this.isArabic = (user.lang || "").startsWith("ar");
        this.tx = TEXTS[this.isArabic ? "ar" : "en"];
        this.state = proxy({ rows: [], limit: PAGE, hasMore: false, available: true, loading: false, exporting: false });
        // refreshed after every save and every button of the form (Post, Cancel, Reset to draft...)
        useBus(this.env.bus, "ODO20-DOC-LOG", () => this.load());
        onWillStart(() => this.load());
    }

    /** the messages of the record (newest first), as rows; one more than limit tells there are more */
    async fetchRows(limit) {
        const r = this.props.record;
        const msgs = await this.orm.searchRead(
            "mail.message",
            [["model", "=", r.resModel], ["res_id", "=", r.resId], ["message_type", "!=", "user_notification"]],
            ["date", "author_id", "body", "subtype_id", "message_type"],
            { order: "date desc, id desc", limit: limit + 1 }
        );
        // Odoo also tracks the lines of the document (journal items...): technical, not shown
        const own = `data-oe-model="${r.resModel}"`;
        const rows = msgs
            .slice(0, limit)
            .filter((m) => !/data-oe-model="/.test(m.body || "") || (m.body || "").includes(own))
            .map((m) => this.toRow(m));
        return { rows, hasMore: msgs.length > limit };
    }

    async load() {
        const r = this.props.record;
        if (!r.resId || !this.state.available) {
            this.state.rows = [];
            return;
        }
        this.state.loading = true;
        try {
            const { rows, hasMore } = await this.fetchRows(this.state.limit);
            this.state.hasMore = hasMore;
            this.state.rows = rows;
        } catch {
            this.state.available = false; // no history for this model, or no access
            this.state.rows = [];
        } finally {
            this.state.loading = false;
        }
    }

    toRow(m) {
        // server date-time is UTC: shown in the user's time zone
        const dt = luxon.DateTime.fromSQL(m.date, { zone: "utc" }).toLocal();
        const div = document.createElement("div");
        div.innerHTML = m.body || "";
        // one change per line in Odoo's text: separated by " ، " here
        div.querySelectorAll("br, li").forEach((el) => el.after(" ، "));
        let text = (div.textContent || "")
            .replace(/ /g, " ")
            .replace(/(^|[\s(])None(?=[\s)→]|$)/g, "$1—") // empty value
            .replace(/\s+/g, " ")
            .replace(/(\s*،\s*)+$/, "")
            .trim();
        // right to left: the arrow from the old value to the new one points left
        if (this.isArabic) {
            text = text.replace(/→/g, "←");
        }
        const subtype = m.subtype_id ? m.subtype_id[1] : "";
        if (!text) {
            text = subtype;
        }
        return {
            id: m.id,
            date: dt.toFormat("dd/MM/yyyy"),
            time: dt.toFormat("HH:mm:ss"),
            user: m.author_id ? m.author_id[1] : this.tx.system,
            op: text,
        };
    }

    /** the whole log of the document as PDF (report 20_077_activity_log.report_activity_log, rows given as data) */
    async exportPdf() {
        if (this.state.exporting) {
            return;
        }
        this.state.exporting = true;
        try {
            const { rows } = await this.fetchRows(5000);
            const d = this.props.record.data || {};
            const doc = d.display_name || d.name || "";
            await this.action.doAction({
                type: "ir.actions.report",
                report_type: "qweb-pdf",
                report_name: "20_077_activity_log.report_activity_log",
                report_file: "20_077_activity_log.report_activity_log",
                name: doc ? `${this.tx.title} - ${String(doc).replace(/[\\/]/g, "-")}` : this.tx.title,
                data: { alog: {
                    title: this.tx.title,
                    doc: doc ? String(doc) : "",
                    rtl: this.isArabic,
                    printed: luxon.DateTime.now().toFormat("dd/MM/yyyy HH:mm"),
                    user: user.name || "",
                    labels: { date: this.tx.date, time: this.tx.time, user: this.tx.user, op: this.tx.op, printed: this.tx.printed, by: this.tx.by },
                    rows: rows.map(({ date, time, user, op }) => ({ date, time, user, op })),
                } },
                context: {},
            });
        } finally {
            this.state.exporting = false;
        }
    }

    async more() {
        this.state.limit += PAGE;
        await this.load();
    }
}

FormController.components = { ...FormController.components, Odo20DocActivityLog };

// Saving and the buttons of the form (Post, Cancel...) refresh the log
patch(FormController.prototype, {
    async onRecordSaved() {
        const res = await super.onRecordSaved(...arguments);
        this.env.bus.trigger("ODO20-DOC-LOG");
        return res;
    },
    async afterExecuteActionButton() {
        const res = await super.afterExecuteActionButton(...arguments);
        this.env.bus.trigger("ODO20-DOC-LOG");
        return res;
    },
});
