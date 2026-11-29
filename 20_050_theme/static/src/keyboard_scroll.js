
/*
 * Page scrolling with the keyboard (arrows, Page Up / Page Down, Home / End, Space): Odoo scrolls its
 * screens inside an inner area (not the page itself), so the browser does not scroll it with the keys
 * unless the mouse was used in it first. This service scrolls the main scroll area of the open screen
 * (or of the open dialog). It does nothing when the key is used by a field, a drop-down, a list row
 * (Odoo's own keyboard navigation) or with Ctrl / Alt / Cmd.
 */
import { registry } from "@web/core/registry";

const KEYS = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "];
const ARROW_STEP = 60;

function isTyping(el) {
    if (!el || el === document.body) {
        return false;
    }
    if (el.isContentEditable) {
        return true;
    }
    if (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) {
        return true;
    }
    return Boolean(el.closest(".dropdown-menu, .o-dropdown--menu, .o_list_table tbody, .o_kanban_record, .o-autocomplete, [role=listbox], [role=menu], .o_field_html, .note-editable"));
}

function isScrollable(el) {
    if (el.scrollHeight <= el.clientHeight + 2 || el.clientHeight < 80) {
        return false;
    }
    const overflow = getComputedStyle(el).overflowY;
    return overflow === "auto" || overflow === "scroll";
}

// the biggest visible scroll area of the open dialog, or of the open screen
function mainScroller() {
    const modals = [...document.querySelectorAll(".modal.d-block, .modal.show")].filter((m) => m.offsetParent || m.getClientRects().length);
    const root = modals.length ? modals[modals.length - 1] : document.querySelector(".o_action_manager");
    if (!root) {
        return null;
    }
    let best = null;
    let bestArea = 0;
    for (const el of [root, ...root.querySelectorAll("*")]) {
        if (!el.getClientRects().length || !isScrollable(el)) {
            continue;
        }
        const area = el.clientWidth * el.clientHeight;
        if (area > bestArea) {
            best = el;
            bestArea = area;
        }
    }
    return best;
}

registry.category("services").add("odo20_keyboard_scroll", {
    start() {
        document.addEventListener("keydown", (ev) => {
            if (ev.defaultPrevented || ev.ctrlKey || ev.altKey || ev.metaKey || !KEYS.includes(ev.key)) {
                return;
            }
            const target = ev.target;
            if (isTyping(target)) {
                return;
            }
            // Space on a button / link presses it
            if (ev.key === " " && target && target !== document.body && target.closest("button, a, [role=button], label")) {
                return;
            }
            const scroller = mainScroller();
            if (!scroller) {
                return;
            }
            const page = Math.max(scroller.clientHeight - 60, ARROW_STEP);
            let top = null;
            if (ev.key === "ArrowDown") {
                top = scroller.scrollTop + ARROW_STEP;
            } else if (ev.key === "ArrowUp") {
                top = scroller.scrollTop - ARROW_STEP;
            } else if (ev.key === "PageDown" || (ev.key === " " && !ev.shiftKey)) {
                top = scroller.scrollTop + page;
            } else if (ev.key === "PageUp" || ev.key === " ") {
                top = scroller.scrollTop - page;
            } else if (ev.key === "Home") {
                top = 0;
            } else if (ev.key === "End") {
                top = scroller.scrollHeight;
            }
            ev.preventDefault();
            scroller.scrollTo({ top, behavior: ev.key.startsWith("Arrow") ? "auto" : "smooth" });
        });
    },
});
