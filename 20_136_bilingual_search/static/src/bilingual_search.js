/** @odoo-module **/
/*
 * Bilingual search, for every search of the program (search bars, filters, drop-down lists of many2one fields):
 * a text condition (ilike) also matches
 *   1. the same text typed with the other keyboard layout («ؤاشهق» ↔ "chair");
 *   2. on the main models (those with the field x_odo20_skey: customers / vendors, products, categories, accounts,
 *      journals, taxes, analytic accounts), every translation of the name ("Chair" finds «كرسي»);
 *      The spelling that does not matter is ignored there: «الامل» finds «الأمل», «شركه» finds «شركة».
 *   3. on the same models, the same name in the other alphabet, approximately: each word is reduced to its "skeleton"
 *      (Arabic and Latin letters mapped to the same consonant classes): "Mohammed" / «محمد» → mhmd.
 * The conditions are added with OR, so nothing that was found before is lost.
 * The rules of words() / skel() are the same as in data/fields.xml (keep both in step).
 */
import { rpc } from "@web/core/network/rpc";
import { user } from "@web/core/user";
import { ORM } from "@web/core/orm_plugin";
import { patch } from "@web/core/utils/patch";

// ------------------------------------------------------------------------------------------------ the skeleton
const DIAC = "ًٌٍَُِّْـ";
const NORM = {
    "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ئ": "ي", "ؤ": "و",
    "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};
const CLS = {
    "ب": "b", "ت": "t", "ط": "t", "ث": "s", "س": "s", "ص": "s", "ش": "x", "ج": "j", "غ": "j", "ح": "h", "ه": "h",
    "ة": "h", "خ": "k", "ك": "k", "ق": "k", "د": "d", "ذ": "d", "ض": "d", "ظ": "d", "ز": "d", "ر": "r", "ف": "f",
    "ل": "l", "م": "m", "ن": "n",
    b: "b", p: "b", t: "t", s: "s", x: "x", j: "j", g: "j", h: "h", k: "k", q: "k", c: "k",
    d: "d", z: "d", r: "r", f: "f", v: "f", l: "l", m: "m", n: "n",
    0: "0", 1: "1", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9",
};
const DIGRAPHS = [["sh", "x"], ["ch", "x"], ["th", "s"], ["kh", "k"], ["gh", "j"], ["dh", "d"], ["ph", "f"]];
const ALNUM = /[\p{L}\p{N}]/u;

export function words(text) {
    const out = [];
    let cur = "";
    for (let ch of String(text || "").toLowerCase()) {
        if (DIAC.includes(ch)) {
            continue;
        }
        ch = NORM[ch] || ch;
        if (ALNUM.test(ch)) {
            cur += ch;
        } else {
            if (cur) {
                out.push(cur);
            }
            cur = "";
        }
    }
    if (cur) {
        out.push(cur);
    }
    return out;
}

/** the spelling that does not matter: hamza on the alef, ta marbuta / ha, alef maqsura / ya, diacritics */
export function flat(text) {
    let out = "";
    for (let ch of String(text || "").trim().toLowerCase()) {
        if (DIAC.includes(ch)) {
            continue;
        }
        ch = NORM[ch] || ch;
        out += ch === "ة" ? "ه" : ch;
    }
    return out;
}

export function skel(w) {
    if (w.length > 3 && w.slice(0, 2) === "ال") {
        w = w.slice(2);
    }
    if (["al", "el", "ال"].includes(w)) {
        return "";
    }
    w = w.replaceAll("x", "k");
    for (const [a, b] of DIGRAPHS) {
        w = w.replaceAll(a, b);
    }
    let s = "";
    for (const ch of w) {
        const c = CLS[ch] || "";
        if (c && s.slice(-1) !== c) {
            s += c;
        }
    }
    if (s.length > 1 && s.slice(-1) === "h") {
        s = s.slice(0, -1);
    }
    return s;
}

// ------------------------------------------------------------------------------------------------ the keyboard
// the standard Arabic (101) layout: the key → the letter
const KEYS = {
    q: "ض", w: "ص", e: "ث", r: "ق", t: "ف", y: "غ", u: "ع", i: "ه", o: "خ", p: "ح", "[": "ج", "]": "د",
    a: "ش", s: "س", d: "ي", f: "ب", g: "ل", h: "ا", j: "ت", k: "ن", l: "م", ";": "ك", "'": "ط",
    z: "ئ", x: "ء", c: "ؤ", v: "ر", b: "لا", n: "ى", m: "ة", ",": "و", ".": "ز", "/": "ظ", "`": "ذ",
};
const BACK = {};
for (const [k, v] of Object.entries(KEYS)) {
    BACK[v] = k;
}
Object.assign(BACK, { "أ": "h", "إ": "y", "آ": "n", "ـ": "j" });
const ARABIC = /[؀-ۿ]/;
const LATIN = /[a-z]/i;

/** the text as if typed with the other layout, or "" when it does not apply */
export function swapKeys(text) {
    const v = String(text || "");
    const ar = ARABIC.test(v);
    const la = LATIN.test(v);
    if (ar === la) {
        return ""; // no letters, or both alphabets: typed on purpose
    }
    let out = "";
    if (la) {
        for (const ch of v.toLowerCase()) {
            out += KEYS[ch] !== undefined ? KEYS[ch] : ch;
        }
    } else {
        const s = v.replaceAll("لا", "\u0001").replaceAll("لأ", "\u0001");
        for (const ch of s) {
            out += ch === "\u0001" ? "b" : BACK[ch] !== undefined ? BACK[ch] : ch;
        }
    }
    return out !== v ? out : "";
}

// ------------------------------------------------------------------------------------------------ the models
const KEY = "x_odo20_skey";
const NAMEISH = new Set(["name", "display_name", "complete_name"]);
const INHERITS = { "product.product": "product.template", "res.users": "res.partner" };
let mapPromise = null;
let map = null; // { keyed: Set, rel: { model: { field: relation } } }

function callKw(model, method, kwargs, args = []) {
    return rpc(`/web/dataset/call_kw/${model}/${method}`, { model, method, args, kwargs }, { silent: true });
}

function loadMap() {
    if (!mapPromise) {
        mapPromise = (async () => {
            const keyed = new Set();
            const rel = {};
            try {
                const res = await callKw("res.users", "read", {}, [[user.userId], ["x_odo20_search_map"]]);
                const text = (res && res[0] && res[0].x_odo20_search_map) || "";
                for (const line of text.split("\n")) {
                    const p = line.split(" ");
                    if (p[0] === "*" && p[1]) {
                        keyed.add(p[1]);
                    } else if (p.length === 3) {
                        (rel[p[0]] = rel[p[0]] || {})[p[1]] = p[2];
                    }
                }
                for (const [child, parent] of Object.entries(INHERITS)) {
                    if (keyed.has(parent)) {
                        keyed.add(child);
                    }
                }
            } catch {
                // the map could not be read: only the keyboard layout is used
            }
            map = { keyed, rel };
            return map;
        })();
    }
    return mapPromise;
}

/** the path of the search key reached by a condition on `path` of `model`, or null */
function keyPath(model, path) {
    if (!map || typeof path !== "string") {
        return null;
    }
    const segs = path.split(".");
    let cur = model;
    const prefix = [];
    for (const seg of segs.slice(0, -1)) {
        const r = map.rel[cur] && map.rel[cur][seg];
        if (!r) {
            return null;
        }
        prefix.push(seg);
        cur = r;
    }
    const last = segs[segs.length - 1];
    if (NAMEISH.has(last) && map.keyed.has(cur)) {
        return [...prefix, KEY].join(".");
    }
    const r = map.rel[cur] && map.rel[cur][last];
    if (r && map.keyed.has(r)) {
        return [...prefix, last, KEY].join(".");
    }
    return null;
}

const TEXT_OPS = new Set(["ilike", "=ilike", "like", "=like", "child_of"]);

function isTextLeaf(t) {
    return (
        Array.isArray(t) &&
        t.length === 3 &&
        typeof t[0] === "string" &&
        TEXT_OPS.has(t[1]) &&
        typeof t[2] === "string" &&
        t[2].trim().length > 0
    );
}

/** the conditions to add with OR to a text condition (each one: a list of domain tokens) */
function alternatives(model, leaf) {
    const [path, op, value] = leaf;
    const alts = [];
    const sw = swapKeys(value);
    if (sw && op !== "child_of") {
        alts.push([[path, op, sw]]);
    }
    const key = keyPath(model, path);
    if (key) {
        for (const q of sw ? [value, sw] : [value]) {
            alts.push([[key, "ilike", flat(q)]]);
            // by sound: only words of 3 consonants or more (shorter ones, e.g. "Amal" / «عميل» → ml, match too much);
            // each one the start of a word of the name
            const ws = words(q).map(skel).filter((w) => w.length >= 3);
            if (ws.length) {
                const group = ws.map((w) => [key, "ilike", "|" + w]);
                alts.push([...Array(group.length - 1).fill("&"), ...group]);
            }
        }
    }
    return alts;
}

function orTokens(terms) {
    return [...Array(terms.length - 1).fill("|"), ...terms.flat(1)];
}

function hasTextLeaf(domain) {
    return Array.isArray(domain) && domain.some(isTextLeaf);
}

export function transformDomain(model, domain) {
    if (!Array.isArray(domain)) {
        return domain;
    }
    const out = [];
    for (const t of domain) {
        if (isTextLeaf(t)) {
            const alts = alternatives(model, t);
            if (alts.length) {
                out.push(...orTokens([[t], ...alts]));
                continue;
            }
        }
        out.push(t);
    }
    return out;
}

// ------------------------------------------------------------------------------------------------ the ORM
const DOMAIN_IN_ARGS = new Set(["search", "search_count", "search_read", "read_group"]);
const NAME_SEARCH = new Set(["name_search", "web_name_search"]);

function withAbort(promise) {
    promise.abort = () => {};
    return promise;
}

patch(ORM.prototype, {
    call(model, method, args = [], kwargs = {}) {
        // drop-down lists: the original results first, then the ones found by the other ways
        if (NAME_SEARCH.has(method)) {
            const name = kwargs.name !== undefined ? kwargs.name : args[0];
            const operator = kwargs.operator || "ilike";
            if (typeof name !== "string" || !name.trim() || operator !== "ilike") {
                return super.call(...arguments);
            }
            return withAbort(
                (async () => {
                    await loadMap();
                    const alts = alternatives(model, ["display_name", "ilike", name]);
                    const res = await super.call(model, method, args, kwargs);
                    const limit = kwargs.limit || (method === "name_search" ? 100 : 8);
                    if (!alts.length || !Array.isArray(res) || res.length >= limit) {
                        return res;
                    }
                    const ids = res.map((r) => (Array.isArray(r) ? r[0] : r.id));
                    const domain = [...(kwargs.domain || []), ["id", "not in", ids], ...orTokens(alts)];
                    const more = await super.call(model, method, [], {
                        ...kwargs,
                        name: "",
                        domain,
                        limit: limit - res.length,
                    });
                    return Array.isArray(more) ? res.concat(more) : res;
                })()
            );
        }
        // searches: the text conditions of the domain get their alternatives
        const inKwargs = hasTextLeaf(kwargs.domain);
        const inArgs = !inKwargs && DOMAIN_IN_ARGS.has(method) && hasTextLeaf(args[0]);
        if (!inKwargs && !inArgs) {
            return super.call(...arguments);
        }
        return withAbort(
            (async () => {
                await loadMap();
                if (inKwargs) {
                    kwargs = { ...kwargs, domain: transformDomain(model, kwargs.domain) };
                } else {
                    args = [transformDomain(model, args[0]), ...args.slice(1)];
                }
                return super.call(model, method, args, kwargs);
            })()
        );
    },
});
