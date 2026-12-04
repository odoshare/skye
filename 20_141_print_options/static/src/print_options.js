/** 20_141_print_options: a PDF report opens a window with three choices instead of downloading directly.
 *  Open     -> /report/pdf/... in a new tab (the PDF viewer of the browser)
 *  Download -> Odoo's download (downloadReport), as before
 *  Print    -> the PDF loaded in a hidden frame, then the print window of the browser
 *  Reports run with the context key "odo20_direct_download" keep Odoo's direct download. */
import { Component, proxy, useProps, t } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { user } from "@web/core/user";
import { rpc } from "@web/core/network/rpc";
import { Dialog } from "@web/core/dialog/dialog";
import { downloadReport, getReportUrl } from "@web/webclient/actions/reports/utils";

const isAr = () => (user.lang || "").startsWith("ar");
const T = (ar, en) => (isAr() ? ar : en);

function pdfUrl(action) {
    const context = { ...user.context, ...(action.context || {}) };
    let url = getReportUrl(action, "pdf", context);
    if (!url.includes("?")) {
        url += `?context=${encodeURIComponent(JSON.stringify(context))}`;
    }
    return url;
}

export class Odo20PrintOptionsDialog extends Component {
    static template = "20_141_print_options.Dialog";
    static components = { Dialog };
    props = useProps({
        action: t.object(),
        close: t.function(),
    });

    setup() {
        this.T = T;
        this.state = proxy({ busy: "" });
    }

    get title() {
        return this.props.action.name || T("طباعة", "Print");
    }

    onOpen() {
        window.open(pdfUrl(this.props.action), "_blank");
        this.props.close();
    }

    async onDownload() {
        const action = this.props.action;
        this.state.busy = "download";
        try {
            let type = action.report_type.slice(5);
            let engine;
            if (type.startsWith("pdf-")) {
                engine = type.slice(4);
                type = "pdf";
            }
            await downloadReport(rpc, action, type, { ...user.context, ...(action.context || {}) }, engine);
        } finally {
            this.state.busy = "";
        }
        this.props.close();
    }

    async onPrint() {
        this.state.busy = "print";
        try {
            const response = await fetch(pdfUrl(this.props.action), { credentials: "same-origin" });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
            document.querySelector("iframe.o_odo20_print_frame")?.remove();
            const frame = document.createElement("iframe");
            frame.className = "o_odo20_print_frame";
            frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";
            frame.onload = () => {
                setTimeout(() => {
                    try {
                        frame.contentWindow.focus();
                        frame.contentWindow.print();
                    } catch {
                        window.open(blobUrl, "_blank");
                    }
                }, 300);
            };
            frame.src = blobUrl;
            document.body.appendChild(frame);
        } catch (error) {
            console.error("20_141_print_options: print failed, opening the PDF", error);
            window.open(pdfUrl(this.props.action), "_blank");
        } finally {
            this.state.busy = "";
        }
        this.props.close();
    }
}

registry.category("ir.actions.report handlers").add(
    "odo20_print_options",
    async (action, options, env) => {
        if (!["qweb-pdf"].includes(action.report_type) && !action.report_type?.startsWith("qweb-pdf-")) {
            return false;
        }
        if ((action.context || {}).odo20_direct_download) {
            return false;
        }
        env.services.dialog.add(Odo20PrintOptionsDialog, { action });
        return true;
    },
    { sequence: 5 }
);
