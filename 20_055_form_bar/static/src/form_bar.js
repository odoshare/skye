/*
 * Skye form bar (20_055_form_bar). Forms on one line: on screens of 992px and wider, the bar of a form (its buttons: Confirm, Print, Preview...
 * and the status: Draft / Posted...) is shown in the line of the control panel (the "New" button, the
 * breadcrumb and the record name on one side, the pager on the other side) instead of a second line under it.
 * The bar keeps its place in the form; it is only displayed (position: fixed) over the free space between the
 * breadcrumb and the pager or the smart buttons of the record (whichever is nearer), so Odoo keeps managing it normally. When it does not fit there (many buttons, a long
 * record name, a narrower screen) it stays in its own line as before. Not for forms opened in a dialog.
 * The position is recalculated when the window, the breadcrumb, the pager or the bar change.
 * Owl 3 (Odoo 20): the root of the form is the signal ref this.rootRef().
 * When smart buttons of the record stand between the bar and the pager (e.g. "Journal Entry" of a voucher), the
 * status (Draft / Posted) is placed on its own at the end of the line, next to the pager, as in the other
 * documents; the buttons of the bar stay before the smart buttons.
 */
import { onMounted, onWillUnmount } from "@odoo/owl";
import { patch } from "@web/core/utils/patch";
import { FormController } from "@web/views/form/form_controller";

const UP = "o_odo20_sb_up";
const GAP = 14;

function contentBox(el) {
    // horizontal extent of the visible content of an element (its children), not of the element itself
    let left = Infinity;
    let right = -Infinity;
    for (const c of el.querySelectorAll(":scope > *")) {
        const r = c.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
            left = Math.min(left, r.left);
            right = Math.max(right, r.right);
        }
    }
    return left === Infinity ? null : { left, right };
}

const END = "o_odo20_sb_status_end";
const CMP = "o_odo20_cp_compact";
const PACK = "o_odo20_cp_packed";

function resetActions(main) {
    const act = main.querySelector(`.o_control_panel_actions.${PACK}`);
    if (act) {
        act.classList.remove(PACK);
        act.style.removeProperty("transform");
    }
}

function resetStatus(sb) {
    const st = sb.querySelector(`.${END}`);
    if (st) {
        st.classList.remove(END);
        st.style.removeProperty("top");
        st.style.removeProperty("left");
    }
}

function reset(sb) {
    resetStatus(sb);
    sb.classList.remove(UP);
    sb.style.removeProperty("top");
    sb.style.removeProperty("left");
    sb.style.removeProperty("width");
}

function layout(root) {
    const sb = root && root.querySelector(".o_form_renderer .o_form_statusbar");
    if (!sb) {
        return;
    }
    const main = root.querySelector(".o_control_panel .o_control_panel_main");
    const bc = main && main.querySelector(".o_control_panel_breadcrumbs");
    const nav = main && main.querySelector(".o_control_panel_navigation");
    if (!main || !bc || !nav || window.innerWidth < 992 || !root.isConnected) {
        if (main) {
            main.classList.remove(CMP);
            resetActions(main);
        }
        reset(sb);
        return;
    }
    // first the normal size; when the bar does not fit and smart buttons of the record stand in the line, try again
    // with them (and the buttons of the bar) compact (CMP: no icon of the smart buttons, smaller padding)
    main.classList.remove(CMP);
    resetActions(main);
    if (place(main, bc, nav, sb)) {
        return;
    }
    const actions = main.querySelector(".o_control_panel_actions");
    if (actions && contentBox(actions)) {
        main.classList.add(CMP);
        if (place(main, bc, nav, sb, actions)) {
            return;
        }
        main.classList.remove(CMP);
        resetActions(main);
        place(main, bc, nav, sb);
    }
}

// the bar in the line of the control panel; false (and the bar in its own line) when it does not fit
// compact: the smart buttons (actions) are moved next to the pager, at the end of the line, so the bar starts right
// after the breadcrumb ("New") and has the whole middle of the line
function place(main, bc, nav, sb, packed = null) {
    const a = contentBox(bc);
    const b = contentBox(nav);
    let packBox = null;
    if (packed) {
        const pb = contentBox(packed);
        const mb = main.getBoundingClientRect();
        const rtl0 = a && a.left > mb.left + mb.width / 2;
        if (pb) {
            const w = pb.right - pb.left;
            const left = rtl0 ? (b ? b.right : mb.left) + GAP : (b ? b.left : mb.right) - GAP - w;
            packBox = { left, right: left + w, dx: left - pb.left };
        }
    }
    if (!a) {
        reset(sb);
        return false;
    }
    // free space between the breadcrumb and the nearest of the pager and the smart buttons of the record
    // (.o_control_panel_actions: "Journal Entry", "Purchases"...), either side, for Arabic and English
    let start;
    let end;
    const mainBox = main.getBoundingClientRect();
    const actions = packed ? null : main.querySelector(".o_control_panel_actions");
    const others = [b, actions && contentBox(actions), packBox].filter(Boolean);
    if (a.left > mainBox.left + mainBox.width / 2) {
        // breadcrumb on the right (Arabic): up to the nearest box on its left
        const left = others.filter((o) => o.right <= a.left).map((o) => o.right);
        start = (left.length ? Math.max(...left) : mainBox.left) + GAP;
        end = a.left - GAP;
    } else {
        const right = others.filter((o) => o.left >= a.right).map((o) => o.left);
        start = a.right + GAP;
        end = (right.length ? Math.min(...right) : mainBox.right) - GAP;
    }
    // natural width of the bar in its compact one-line style (buttons and status side by side)
    reset(sb);
    sb.classList.add(UP);
    sb.style.width = "max-content";
    // the status (Draft / Posted) at the end of the line, next to the pager, as in the other documents, when
    // smart buttons (e.g. "Journal Entry" of a voucher) stand between: the status goes between them and the pager
    const status = sb.querySelector(":scope > .o_field_statusbar");
    const act = actions && contentBox(actions);
    let statusEnd = null;
    if (status && act && status.getBoundingClientRect().width > 0) {
        const w = status.getBoundingClientRect().width;
        const rtl = a.left > mainBox.left + mainBox.width / 2;
        const s2 = rtl ? (b && b.right <= act.left ? b.right : mainBox.left) + GAP : act.right + GAP;
        const e2 = rtl ? act.left - GAP : (b && b.left >= act.right ? b.left : mainBox.right) - GAP;
        if (e2 - s2 >= w) {
            statusEnd = { el: status, left: rtl ? s2 : e2 - w };
            status.classList.add(END);
        }
    }
    const need = sb.getBoundingClientRect().width;
    const free = end - start;
    if (free < need || free < 120) {
        resetStatus(sb);
        sb.style.removeProperty("width");
        sb.classList.remove(UP);
        return false; // stays in its own line
    }
    const h = sb.getBoundingClientRect().height || 30;
    const top = mainBox.top + Math.max(0, (Math.min(mainBox.height, 40) - Math.min(h, 34)) / 2);
    sb.style.width = free + "px";
    sb.style.left = start + "px";
    sb.style.top = top + "px";
    if (packed && packBox) {
        packed.classList.add(PACK);
        packed.style.transform = `translateX(${Math.round(packBox.dx)}px)`;
    }
    if (statusEnd) {
        statusEnd.el.style.left = statusEnd.left + "px";
        statusEnd.el.style.top = top + "px";
    }
    return true;
}

patch(FormController.prototype, {
    setup() {
        super.setup(...arguments);
        if (this.env.inDialog) {
            return;
        }
        let frame = 0;
        const schedule = () => {
            if (!frame) {
                frame = requestAnimationFrame(() => {
                    frame = 0;
                    layout(this.rootRef());
                });
            }
        };
        let resizeObs = null;
        let mutationObs = null;
        onMounted(() => {
            const root = this.rootRef();
            if (!root) {
                return;
            }
            schedule();
            window.addEventListener("resize", schedule);
            resizeObs = new ResizeObserver(schedule);
            resizeObs.observe(root);
            const cp = root.querySelector(".o_control_panel");
            if (cp) {
                resizeObs.observe(cp);
            }
            // buttons shown / hidden, status changed, record name or pager changed
            mutationObs = new MutationObserver((records) => {
                if (records.some((r) => !(r.type === "attributes" && r.target.classList && (r.target.classList.contains("o_form_statusbar") || r.target.classList.contains("o_control_panel_main") || r.target.classList.contains("o_control_panel_actions") || r.target.classList.contains("o_field_statusbar"))))) {
                    schedule();
                }
            });
            mutationObs.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
        });
        onWillUnmount(() => {
            window.removeEventListener("resize", schedule);
            if (frame) {
                cancelAnimationFrame(frame);
            }
            resizeObs && resizeObs.disconnect();
            mutationObs && mutationObs.disconnect();
        });
    },
});
