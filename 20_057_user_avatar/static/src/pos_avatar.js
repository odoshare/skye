/*
 * Skye user avatar in the point of sale register (20_057_user_avatar): the cashier picture in the header (and any
 * picture of a user in the register) is the faceless man of Skye in the colour of the user, like in the backend,
 * instead of Odoo's letter on a coloured square. Pictures of customers are not touched.
 */
const COLORS = ["#1971C2", "#E8590C", "#2B8A3E", "#C92A2A", "#7048E8", "#1864AB", "#F08C00", "#A61E4D", "#087F5B", "#364FC7"];

function avatarSrc(userId) {
    const c = COLORS[Math.abs(userId || 0) % COLORS.length];
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><clipPath id="r"><rect width="120" height="120" rx="26"/></clipPath></defs>` +
        `<g clip-path="url(#r)"><rect width="120" height="120" fill="#FFFFFF"/><rect width="120" height="120" fill="${c}" fill-opacity="0.13"/>` +
        `<circle cx="60" cy="46" r="21" fill="${c}"/><path d="M18 124 Q20 76 60 76 Q100 76 102 124 Z" fill="${c}"/></g></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const RE_USER = /\/web\/image\/res\.users\/(\d+)\/(avatar|image)_\d+|\/web\/image\?(?=.*model=res\.users)(?=.*\bid=(\d+))/;

function fix(img) {
    const src = img.getAttribute("src") || "";
    const m = RE_USER.exec(src);
    if (m) {
        img.setAttribute("src", avatarSrc(parseInt(m[1] || m[3])));
    }
}

function scan(root) {
    if (root.tagName === "IMG") {
        fix(root);
    }
    root.querySelectorAll && root.querySelectorAll("img").forEach(fix);
}

const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
        if (m.type === "attributes") {
            fix(m.target);
        } else {
            m.addedNodes.forEach((n) => n.nodeType === 1 && scan(n));
        }
    }
});
observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
scan(document.documentElement);
