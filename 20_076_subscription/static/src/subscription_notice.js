/** @odoo-module **/
/*
 * System subscription notice.
 *  - Shared service "20_076_subscription": reads the subscription record (server-computed status)
 *    at start-up and every 15 minutes.
 *  - Non-administrators (Access Rights / ordinary users):
 * All fixed texts follow the user's language (TEXTS.ar / TEXTS.en).
 *      warning  -> dialog; "Close" hides it for 24 hours (per browser), until the end date
 *      expired / unset (no start date) -> full-screen blocking message (only "Log out")
 *  - Administrators (base.group_system): small side notice (same 24-hour close), normal use.
 *  - Everyone: small top-bar badge "end date + days left in a circle". Lowest priority in the
 *    top bar: it hides itself when the menu sections of the current app need the space.
 */
import { Component, proxy, signal, onWillStart, onMounted, onWillDestroy } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { user } from "@web/core/user";
import { browser } from "@web/core/browser/browser";

const RECHECK_MS = 15 * 60 * 1000;
const CLOSE_MS = 24 * 60 * 60 * 1000;
const FIELDS = [
    "x_status", "x_days_left", "x_end_date", "x_today",
    "x_warning_message", "x_expired_message", "x_unset_message", "x_contact", "x_support_link",
];

function isArabicLang(lang) {
    return (lang || "").startsWith("ar");
}

function daysText(n, ar) {
    if (!ar) {
        if (n <= 0) return "today";
        return n === 1 ? "1 day" : `${n} days`;
    }
    if (n <= 0) return "اليوم";
    if (n === 1) return "يوم واحد";
    if (n === 2) return "يومين";
    if (n <= 10) return `${n} أيام`;
    return `${n} يوماً`;
}

// Fixed texts of the notices, in the user's language (the messages themselves come translated from the server)
const TEXTS = {
    ar: {
        logout: "تسجيل الخروج",
        close: "إغلاق",
        hide24: "إخفاء لمدة 24 ساعة",
        title: "اشتراك النظام",
        warningTitle: "تنبيه بقرب انتهاء الاشتراك",
        unsetTitle: "لم يُحدَّد اشتراك النظام",
        expiredTitle: "انتهى اشتراك النظام",
        unsetText: "لم يُحدَّد تاريخ بداية اشتراك النظام بعد، ولا يمكن استخدام النظام حتى يُحدَّد. يُرجى التواصل مع مزوّد الخدمة.",
        adminUnset: "لم يُحدَّد تاريخ بداية اشتراك النظام. المستخدمون (غير مديري النظام) لا يستطيعون استخدام النظام حتى يُحدَّد.",
        adminExpired: (date) => `انتهى اشتراك النظام بتاريخ ${date}. المستخدمون (غير مديري النظام) لا يستطيعون استخدام النظام حتى التجديد.`,
        adminWarning: (date, days) => `ينتهي اشتراك النظام بتاريخ ${date}، أي بعد ${days}.`,
        badgeLabel: "نهاية الاشتراك",
        support: "الدعم الفني",
        supportTitle: "التواصل مع الدعم الفني عبر واتساب",
        badgeTitle: (date, days) => `ينتهي اشتراك النظام بتاريخ ${date}، والمتبقي ${days}`,
        openSettings: "اضغط هنا لضبط الاشتراك",
    },
    en: {
        logout: "Log out",
        close: "Close",
        hide24: "Hide for 24 hours",
        title: "System subscription",
        warningTitle: "Subscription ending soon",
        unsetTitle: "System subscription not set",
        expiredTitle: "System subscription expired",
        unsetText: "The start date of the system subscription has not been set yet, and the system cannot be used until it is set. Please contact your service provider.",
        adminUnset: "The start date of the system subscription has not been set. Users (other than administrators) cannot use the system until it is set.",
        adminExpired: (date) => `The system subscription expired on ${date}. Users (other than administrators) cannot use the system until it is renewed.`,
        adminWarning: (date, days) => `The system subscription ends on ${date}, in ${days}.`,
        badgeLabel: "Subscription end",
        support: "Technical support",
        supportTitle: "Contact technical support on WhatsApp",
        badgeTitle: (date, days) => `The system subscription ends on ${date} (${days} left)`,
        openSettings: "Click here to set the subscription",
    },
};

function formatDate(value) {
    // value: "YYYY-MM-DD" -> "DD/MM/YYYY"
    if (!value) return "";
    const [y, m, d] = value.split("-");
    return `${d}/${m}/${y}`;
}

// ---------------------------------------------------------------- shared service
const subscriptionService = {
    dependencies: ["orm"],
    start(env, { orm }) {
        const state = proxy({ sub: null, now: Date.now() });
        async function load() {
            try {
                const res = await orm.searchRead("x_odo20_subscription", [], FIELDS, { limit: 1 });
                state.sub = res[0] || null;
            } catch {
                state.sub = null;
            }
            state.now = Date.now();
        }
        const ready = load();
        browser.setInterval(load, RECHECK_MS);
        return { state, ready, load };
    },
};
registry.category("services").add("20_076_subscription", subscriptionService);

// ---------------------------------------------------------------- notices (dialog / block / side)
export class Odo20SubscriptionNotice extends Component {
    static template = "20_076_subscription.Notice";

    setup() {
        this.user = user;
        this.subscription = useService("20_076_subscription");
        this.state = this.subscription.state;
        this.local = proxy({ closedAt: this.readClosedAt() });
        this.isSystem = !!this.user.isSystem;
        // subscription managers (the provider) can open the subscription page from the side notice
        this.action = useService("action");
        this.access = proxy({ canManage: false });
        this.isArabic = isArabicLang(this.user.lang);
        this.tx = TEXTS[this.isArabic ? "ar" : "en"];
        this.dir = this.isArabic ? "rtl" : "ltr";
        this.blockKeys = (ev) => {
            if (this.isBlocked && !(ev.target && ev.target.closest && ev.target.closest(".o_odo20_sub_block"))) {
                ev.stopPropagation();
                ev.preventDefault();
            }
        };
        onWillStart(async () => {
            await this.subscription.ready;
            if (this.isSystem) {
                this.access.canManage = await this.user.hasGroup("20_076_subscription.group_subscription_manager");
            }
        });
        browser.addEventListener("keydown", this.blockKeys, true);
        onWillDestroy(() => browser.removeEventListener("keydown", this.blockKeys, true));
    }

    get closeKey() {
        return `odo20_sub_closed_at_${this.user.userId}`;
    }
    readClosedAt() {
        try {
            return parseInt(browser.localStorage.getItem(this.closeKey) || "0", 10) || 0;
        } catch {
            return 0;
        }
    }
    get closedRecently() {
        // closed less than 24 hours ago (state.now is refreshed with every reload of the status)
        return this.local.closedAt && this.state.now - this.local.closedAt < CLOSE_MS;
    }

    get status() {
        return this.state.sub ? this.state.sub.x_status : "active";
    }
    get isBlocked() {
        return ["expired", "unset"].includes(this.status) && !this.isSystem;
    }
    get showWarningDialog() {
        return this.status === "warning" && !this.isSystem && !this.closedRecently;
    }
    get showAdminNotice() {
        return this.isSystem && ["warning", "expired", "unset"].includes(this.status) && !this.closedRecently;
    }

    fill(text) {
        const sub = this.state.sub;
        return (text || "")
            .replaceAll("{date}", formatDate(sub.x_end_date))
            .replaceAll("{days}", daysText(sub.x_days_left, this.isArabic));
    }
    get warningText() {
        return this.fill(this.state.sub.x_warning_message);
    }
    get expiredText() {
        return this.fill(this.state.sub.x_expired_message);
    }
    get blockTitle() {
        return this.status === "unset" ? this.tx.unsetTitle : this.tx.expiredTitle;
    }
    get blockText() {
        if (this.status === "unset") {
            return this.state.sub.x_unset_message || this.tx.unsetText;
        }
        return this.expiredText;
    }
    get adminText() {
        const sub = this.state.sub;
        if (this.status === "unset") {
            return this.tx.adminUnset;
        }
        if (this.status === "expired") {
            return this.tx.adminExpired(formatDate(sub.x_end_date));
        }
        return this.tx.adminWarning(formatDate(sub.x_end_date), daysText(sub.x_days_left, this.isArabic));
    }

    closeFor24h() {
        const now = Date.now();
        try {
            browser.localStorage.setItem(this.closeKey, String(now));
        } catch {
            // storage unavailable: closed for this page only
        }
        this.local.closedAt = now;
        this.state.now = now;
    }

    /** side notice clicked (not its close button): open the subscription page */
    openSubscription(ev) {
        if (!this.access.canManage || (ev.target && ev.target.closest && ev.target.closest(".btn-close"))) {
            return;
        }
        this.action.doAction("20_076_subscription.action_subscription");
    }

    logout() {
        browser.location.href = "/web/session/logout";
    }
}

registry.category("main_components").add("Odo20SubscriptionNotice", {
    Component: Odo20SubscriptionNotice,
});

// ---------------------------------------------------------------- top-bar badge
export class Odo20SubscriptionBadge extends Component {
    static template = "20_076_subscription.Badge";

    setup() {
        this.user = user;
        this.subscription = useService("20_076_subscription");
        this.state = this.subscription.state;
        this.ui = proxy({ hidden: false });
        this.root = signal.ref();
        this.badgeWidth = 0;
        this.isArabic = isArabicLang(this.user.lang);
        this.tx = TEXTS[this.isArabic ? "ar" : "en"];
        this.check = this.check.bind(this);
        onWillStart(() => this.subscription.ready);
        onMounted(() => {
            this.navbar = this.root() && this.root().closest(".o_main_navbar");
            browser.addEventListener("resize", this.check);
            if (this.navbar) {
                // menu sections change (app switch, Odoo "more" menu adaptation)
                this.observer = new MutationObserver(() => this.scheduleCheck());
                this.observer.observe(this.navbar, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
            }
            this.scheduleCheck();
        });
        onWillDestroy(() => {
            browser.removeEventListener("resize", this.check);
            if (this.observer) this.observer.disconnect();
            browser.clearTimeout(this.timer);
        });
    }

    get visible() {
        const sub = this.state.sub;
        return !!(sub && sub.x_end_date && ["active", "warning", "expired"].includes(sub.x_status));
    }
    get supportLink() {
        const link = ((this.state.sub && this.state.sub.x_support_link) || "").trim();
        if (!link) return "";
        return /^https?:\/\//i.test(link) ? link : `https://${link}`;
    }
    get days() {
        return Math.max(this.state.sub.x_days_left, 0);
    }
    /** the circle turns red one month (30 days or less) before the end of the subscription */
    get lastMonth() {
        return this.visible && this.state.sub.x_days_left <= 30;
    }
    get label() {
        return this.tx.badgeLabel;
    }
    get dateText() {
        return formatDate(this.state.sub.x_end_date);
    }
    get title() {
        return this.tx.badgeTitle(this.dateText, daysText(this.days, this.isArabic));
    }

    scheduleCheck() {
        browser.clearTimeout(this.timer);
        // after Odoo's own (debounced 250 ms) adaptation of the menu sections
        this.timer = browser.setTimeout(this.check, 400);
    }

    /**
     * Lowest priority in the top bar: the badge is shown only if all menu sections of the
     * current app fit. Hysteresis avoids flickering: hide as soon as Odoo needs its "more" menu,
     * show again only when the free space can hold the badge.
     */
    check() {
        const el = this.root();
        if (!el || !this.navbar) return;
        const sections = this.navbar.querySelector(".o_menu_sections");
        let hidden;
        if (!sections || sections.offsetWidth === 0) {
            // no sections in the top bar (home screen, small screen, or a theme that moves them)
            hidden = false;
        } else {
            const overflowing = !!sections.querySelector(":scope > .o_menu_sections_more");
            if (overflowing) {
                hidden = true;
            } else {
                const used = [...sections.children]
                    .filter((c) => !c.classList.contains("d-none"))
                    .reduce((sum, c) => sum + c.getBoundingClientRect().width, 0);
                const free = sections.getBoundingClientRect().width - used;
                hidden = this.ui.hidden ? free < this.badgeWidth + 16 : false;
            }
        }
        if (!this.ui.hidden && el.offsetWidth) {
            this.badgeWidth = el.offsetWidth;
        }
        if (hidden !== this.ui.hidden) {
            this.ui.hidden = hidden;
            // let Odoo re-adapt the menu sections to the new free space
            browser.setTimeout(() => browser.dispatchEvent(new Event("resize")), 0);
        }
    }
}

registry.category("systray").add("20_076_subscription.badge", { Component: Odo20SubscriptionBadge }, { sequence: 1000 });
