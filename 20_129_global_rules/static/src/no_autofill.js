/** @odoo-module **/
/*
 * The whole program: no browser history list (names, cities, numbers typed before) under any field. Odoo sets
 * autocomplete="off", which Chrome ignores on the fields it takes for a name or an address; an unknown value
 * ("chrome-off") makes it show nothing. A MutationObserver on the page also covers fields drawn later (dialogs,
 * new list rows, search bar). Password fields are left alone so saved passwords keep working.
 */
const SELECTOR = "input:not([type=password]):not([type=radio]):not([type=checkbox]):not([type=file]):not([type=hidden]):not([autocomplete=chrome-off]), textarea:not([autocomplete=chrome-off])";

function noAutofill(root) {
    if (!root || !root.querySelectorAll) {
        return;
    }
    if (root.matches && root.matches(SELECTOR)) {
        root.setAttribute("autocomplete", "chrome-off");
    }
    for (const el of root.querySelectorAll(SELECTOR)) {
        el.setAttribute("autocomplete", "chrome-off");
    }
}

function start() {
    noAutofill(document.body);
    new MutationObserver((mutations) => {
        for (const m of mutations) {
            if (m.type === "attributes") {
                noAutofill(m.target);
            } else {
                for (const n of m.addedNodes) {
                    if (n.nodeType === 1) {
                        noAutofill(n);
                    }
                }
            }
        }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["autocomplete"] });
}

if (document.body) {
    start();
} else {
    document.addEventListener("DOMContentLoaded", start);
}
