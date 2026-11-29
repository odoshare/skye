"""Generates skye20/mods/20_501_reports_permissions (permissions tab "Reports", 1101-1115 + one permission per report from 1121).
The list of the reports is read from 20_500_reports_dashboard/static/src/report_defs.js (node)."""
import os, sys, json, shutil, subprocess
sys.path.insert(0, os.path.dirname(__file__))
from permgen import *

MOD = '20_501_reports_permissions'
D = '/home/claude/skye20/mods/' + MOD
SEC = 'report'
DEFS = '/home/claude/skye20/mods/20_500_reports_dashboard/static/src/report_defs.js'

js = open(DEFS, encoding='utf-8').read()
js = '\n'.join(l for l in js.split('\n') if not l.startswith('import ')).replace('export ', '')
js += '\nconsole.log(JSON.stringify(SECTIONS.map(x=>({key:x.key,name:x.name,reports:x.reports.map(r=>({key:r.key,name:r.name,kind:r.kind,model:r.model||null}))}))))'
SECTIONS = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)

AM = 'account.move:read'
SEC_PERMS = [  # section key, number, Arabic, English, probe
    ('tax', 1102, 'قسم تقرير الضريبة والصفحة الرئيسية (الإقرار الربع سنوي)', 'VAT report section and the home page (quarterly return)', AM),
    ('sales', 1103, 'قسم تقارير المبيعات', 'Sales reports section', 'sale.order:read'),
    ('purchases', 1104, 'قسم تقارير المشتريات', 'Purchase reports section', 'purchase.order:read'),
    ('pos', 1105, 'قسم تقارير نقاط البيع', 'Point of sale reports section', 'pos.order:read'),
    ('sales_invoices', 1106, 'قسم تقارير فواتير المبيعات', 'Sales invoice reports section', AM),
    ('purchase_invoices', 1107, 'قسم تقارير فواتير المشتريات', 'Purchase invoice reports section', AM),
    ('finance', 1108, 'قسم التقارير المالية (كشوف الحساب والتحصيل والأعمار)', 'Financial reports section (statements, collections, ageing)', 'account.payment:read'),
    ('stock', 1109, 'قسم تقارير المخازن', 'Inventory reports section', 'stock.quant:read'),
    ('accounting', 1110, 'قسم الحسابات (قائمة الدخل والميزانية والميزان والأستاذ)', 'Accounting section (P&L, balance sheet, trial balance, ledgers)', 'account.move.line:read'),
]
assert [s['key'] for s in SECTIONS] == [s[0] for s in SEC_PERMS], [s['key'] for s in SECTIONS]
SEC_PROBE = {k: p for k, n, a, e, p in SEC_PERMS}

SPECS = [(1101, 'rep_access', SEC, 'general', 'الدخول لصفحة التقارير', 'Open the reports page', 'group:account.group_account_invoice')]
SPECS += [(n, 'rep_sec_' + k, SEC, 'general', a, e, p) for k, n, a, e, p in SEC_PERMS]
SPECS += [
    (1111, 'rep_export_xlsx', SEC, 'general', 'تصدير التقارير إلى Excel', 'Export the reports to Excel', AM),
    (1112, 'rep_export_pdf', SEC, 'general', 'تصدير وطباعة التقارير PDF', 'Export and print the reports as PDF', AM),
    (1113, 'rep_margin', SEC, 'custom', 'مشاهدة الهامش وقيمة المخزون (بدونها: أعمدة الهامش وتقرير تقييم المخزون مخفية)', 'See the margin and the stock value (without it: margin columns and the stock valuation report are hidden)', AM),
    (1114, 'rep_all_users', SEC, 'custom', 'تقارير كل المستخدمين (بدونها: مستنداته فقط، وتختفي التقارير اللي مفيهاش مستخدم)', 'Reports of all users (without it: his own documents only; reports without a user are hidden)', AM),
    (1115, 'rep_open_docs', SEC, 'custom', 'فتح المستندات والقيود من التقرير (الضغط على رقم أو صف)', 'Open the documents and journal items from a report (click on an amount or a line)', AM),
]
# one permission per report (a report shown in two sections = one permission)
seen, num = {}, 1121
for s in SECTIONS:
    for r in s['reports']:
        if r['key'] in seen:
            i = seen[r['key']]
            n, code, sec, lvl, ar, en, probe = SPECS[i]
            SPECS[i] = (n, code, sec, lvl, ar.replace(' ← ', ' / %s ← ' % s['name']['ar'], 1), en.replace(' > ', ' / %s > ' % s['name']['en'], 1), probe)
            continue
        seen[r['key']] = len(SPECS)
        SPECS.append((num, 'rep_r_' + r['key'], SEC, 'custom', '%s ← %s' % (s['name']['ar'], r['name']['ar']),
                      '%s > %s' % (s['name']['en'], r['name']['en']), SEC_PROBE[s['key']]))
        num += 1
assert num <= 1200, num
NUM = {c: n for n, c, *_ in SPECS}
LBL = {c: (a, e) for n, c, s_, l, a, e, p in SPECS}

if os.path.exists(D):
    shutil.rmtree(D)
os.makedirs(D)
w(D + '/security/groups.xml', groups_xml(MOD, 'Reports', SPECS))
w(D + '/data/catalog.xml', catalog_xml(MOD, SPECS))
w(D + '/i18n/ar.po', po_file(MOD, 'Reports', 'التقارير', [
    ('Each report', 'كل تقرير لوحده', 'view_users_form_' + MOD),
    ('A report is shown when its section (1102-1110) and its own permission are both ticked.',
     'التقرير بيظهر لما يكون القسم بتاعه (1102-1110) والصلاحية بتاعته هو الاتنين متعلّمين.', 'view_users_form_' + MOD)]))


# the section "report" of x_odo20_perm.x_section: added by 20_002_permissions 20.0.1.2.0; added here too when the
# base on the server is older (the catalog below needs it)
w(D + '/data/section.xml', HEAD + '''    <!-- Section "report" (Reports) in the permissions base, if the installed base does not have it yet -->
    <record id="action_section" model="ir.actions.server">
        <field name="name">Permissions: reports section</field>
        <field name="model_id" ref="base.model_ir_model_fields"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[
f = env.ref('20_002_permissions.perm_field_x_section')
if 'report' not in f.selection_ids.mapped('value'):
    env['ir.model.fields.selection'].sudo().create({'field_id': f.id, 'value': 'report', 'name': 'Reports',
        'sequence': max(f.selection_ids.mapped('sequence') or [0]) + 1})
]]></field>
    </record>
    <function model="ir.actions.server" name="run" eval="[ref('action_section')]"/>
''' + FOOT)

# the permissions of the current user, read once by the reports page ("*" = all: administrator)
w(D + '/data/fields.xml', HEAD + '''    <!-- Codes of the report permissions of the user (read by the reports page, static/src/report_permissions.js) -->
    <record id="field_res_users__x_odo20_rep_codes" model="ir.model.fields">
        <field name="model_id" ref="base.model_res_users"/>
        <field name="name">x_odo20_rep_codes</field>
        <field name="field_description">Report Permissions</field>
        <field name="ttype">char</field>
        <field name="store" eval="False"/>
        <field name="compute"><![CDATA[
data = self.env['ir.model.data'].sudo().search([('module', '=', '%s'), ('model', '=', 'res.groups')])
for rec in self:
    u = rec.sudo()
    if u.has_group('base.group_system'):
        rec['x_odo20_rep_codes'] = '*'
    else:
        mine = set(u.all_group_ids.ids)
        rec['x_odo20_rep_codes'] = ','.join(d.name[2:] for d in data if d.res_id in mine)
]]></field>
        <field name="state">manual</field>
    </record>
''' % MOD + FOOT)

# user tab: general, custom, then the reports one by one
def block(dom):
    return '''                        <field name="x_odo20_perm_ids" widget="many2many_checkboxes" nolabel="1" class="o_odo20_perm_list" domain="%(d)s" groups="base.group_system"/>
                        <field name="x_odo20_perm_ids" widget="many2many_checkboxes" nolabel="1" class="o_odo20_perm_list" domain="%(dh)s" groups="!base.group_system"/>
''' % {'d': escape(dom), 'dh': escape(dom[:-1] + ", ('x_hidden', '=', False)]")}

w(D + '/views/users_page.xml', HEAD + '''    <!-- User page, "Permissions" tab: Reports -->
    <record id="view_users_form_%(mod)s" model="ir.ui.view">
        <field name="name">res.users.form.%(mod)s</field>
        <field name="model">res.users</field>
        <field name="inherit_id" ref="20_002_permissions.view_users_form_odo20_permissions"/>
        <field name="arch" type="xml">
            <xpath expr="//notebook[@name='odo20_perm_notebook']" position="inside">
                <page string="Reports" name="%(mod)s">
                    <div invisible="x_odo20_perm_scope == 'custom'">
                        <h5 class="mt-2 mb-2">General permissions</h5>
%(gen)s                    </div>
                    <hr invisible="x_odo20_perm_scope != 'both'"/>
                    <div invisible="x_odo20_perm_scope == 'general'">
                        <h5 class="mt-2 mb-2">Custom permissions</h5>
%(cus)s                        <h5 class="mt-3 mb-1">Each report</h5>
                        <p class="text-muted mb-2">A report is shown when its section (1102-1110) and its own permission are both ticked.</p>
%(each)s                    </div>
                </page>
            </xpath>
        </field>
    </record>
''' % {'mod': MOD,
       'gen': block("[('x_section', '=', 'report'), ('x_level', '=', 'general')]"),
       'cus': block("[('x_section', '=', 'report'), ('x_level', '=', 'custom'), ('x_number', '<', 1120)]"),
       'each': block("[('x_section', '=', 'report'), ('x_level', '=', 'custom'), ('x_number', '>', 1120)]")} + FOOT)

# 1101: the reports menu of Invoicing also needs the permission (the parent menus keep the rights of the app)
w(D + '/data/menus.xml', HEAD + '''    <!-- 1101: the menu "Quarterly VAT Returns" (reports page) gets the hidden group g_rep_access -->
    <record id="action_menus" model="ir.actions.server">
        <field name="name">Permissions: reports menu</field>
        <field name="model_id" ref="base.model_ir_ui_menu"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[
g = env.ref('%s.g_rep_access')
m = env.ref('20_500_reports_dashboard.menu_reports_vat', raise_if_not_found=False)
if m and g not in m.group_ids:
    m.sudo().write({'group_ids': [(4, g.id)]})
]]></field>
    </record>
    <function model="ir.actions.server" name="run" eval="[ref('action_menus')]"/>
''' % MOD + FOOT)

msg = {c: {'ar': 'ليس لديك صلاحية رقم %d: %s' % (NUM[c], LBL[c][0]), 'en': 'You do not have permission No. %d: %s' % (NUM[c], LBL[c][1])}
       for c in ('rep_access', 'rep_export_xlsx', 'rep_export_pdf', 'rep_open_docs')}
w(D + '/static/src/report_permissions.js', '''/** 20_501_reports_permissions: the reports page (20_500_reports_dashboard) follows the user's permissions (tab "Reports").
 *  1101 the page, 1102-1110 the sections (1102 also the home page), 1111 Excel, 1112 PDF, 1113 margin and stock value,
 *  1114 reports of all users (without it: own documents only), 1115 open documents from a report, 1121+ each report.
 *  The codes are read once when the page opens (res.users.x_odo20_rep_codes, "*" = administrator). */
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { Odo20Reports } from "@20_500_reports_dashboard/reports";
import { ReportView } from "@20_500_reports_dashboard/report_view";

const MSG = %(msg)s;
// the user field of the models, for "own documents only" (1114); other reports are hidden without 1114
const OWN = {
    "sale.order": "user_id", "sale.report": "user_id", "purchase.order": "user_id", "purchase.report": "user_id",
    "pos.order": "user_id", "pos.session": "user_id", "report.pos.order": "user_id", "pos.payment": "pos_order_id.user_id",
    "account.move": "invoice_user_id", "account.invoice.report": "invoice_user_id", "account.payment": "create_uid",
    "stock.picking": "user_id",
};
const MARGIN_FIELDS = ["margin", "price_margin"];
const COST_REPORTS = ["stock_valuation"];

let PERMS = { all: true, codes: new Set() };
const can = (code) => PERMS.all || PERMS.codes.has(code);

function warn(env, code) {
    const ar = (user.lang || "").startsWith("ar");
    env.services.notification.add(MSG[code][ar ? "ar" : "en"], { type: "warning" });
}

async function loadPerms(orm) {
    try {
        const [rec] = await orm.read("res.users", [user.userId], ["x_odo20_rep_codes"]);
        const v = (rec && rec.x_odo20_rep_codes) || "";
        PERMS = v === "*" ? { all: true, codes: new Set() } : { all: false, codes: new Set(v.split(",").filter(Boolean)) };
    } catch (error) {
        console.error("20_501_reports_permissions: permissions not read", error);
        PERMS = { all: false, codes: new Set() };
    }
}

function adapt(r, margin, all) {
    let out = r;
    if (!margin && r.measures && r.measures.some((m) => MARGIN_FIELDS.includes(m.field))) {
        out = { ...out, measures: r.measures.filter((m) => !MARGIN_FIELDS.includes(m.field)) };
    }
    if (!all) {
        out = { ...out, domain: [...(r.domain || []), [OWN[r.model], "=", user.userId]] };
    }
    return out;
}

patch(Odo20Reports.prototype, {
    async loadAvailable() {
        await Promise.all([super.loadAvailable(...arguments), loadPerms(this.orm)]);
        const ar = this.isArabic ? "ar" : "en";
        this.odo20Notice = false;
        if (!can("rep_access")) {
            this.sections = [];
            this.odo20HasHome = false;
            this.odo20Notice = MSG.rep_access[ar];
            this.state.section = false;
            this.state.report = false;
            return;
        }
        const margin = can("rep_margin");
        const all = can("rep_all_users");
        this.sections = this.sections.filter((s) => can("rep_sec_" + s.key)).map((s) => ({
            ...s,
            reports: s.reports
                .filter((r) => can("rep_r_" + r.key))
                .filter((r) => margin || !COST_REPORTS.includes(r.key))
                .filter((r) => all || ((r.kind === "docs" || r.kind === "analysis") && OWN[r.model]))
                .map((r) => adapt(r, margin, all)),
        })).filter((s) => s.reports.length);
        // the home page shows the VAT of the whole company: section 1102 and all users (1114)
        this.odo20HasHome = can("rep_sec_tax") && all;
        const keys = this.sections.map((s) => s.key);
        if (this.state.section && !keys.includes(this.state.section)) {
            this.state.section = false;
            this.state.report = false;
        }
        if (!this.state.section && !this.odo20HasHome) {
            this.state.section = keys[0] || false;
        }
        if (!keys.length && !this.odo20HasHome) {
            this.odo20Notice = this.isArabic ? "لا توجد تقارير متاحة لك. راجع مدير النظام." : "No report is available to you. Please contact your administrator.";
        }
    },
    odo20Can(code) {
        return can(code);
    },
    goHome() {
        if (this.odo20HasHome === false) {
            if (this.sections && this.sections.length) {
                this.openSection(this.state.section || this.sections[0].key);
            }
            return;
        }
        return super.goHome(...arguments);
    },
    async exportHome(format) {
        const code = format === "xlsx" ? "rep_export_xlsx" : "rep_export_pdf";
        if (!can(code)) {
            return warn(this.env, code);
        }
        return super.exportHome(...arguments);
    },
    openItems() {
        if (!can("rep_open_docs")) {
            return warn(this.env, "rep_open_docs");
        }
        return super.openItems(...arguments);
    },
});

patch(ReportView.prototype, {
    odo20Can(code) {
        return can(code);
    },
    async exportExcel() {
        if (!can("rep_export_xlsx")) {
            return warn(this.env, "rep_export_xlsx");
        }
        return super.exportExcel(...arguments);
    },
    async exportPdf() {
        if (!can("rep_export_pdf")) {
            return warn(this.env, "rep_export_pdf");
        }
        return super.exportPdf(...arguments);
    },
    openRecord() {
        if (!can("rep_open_docs")) {
            return warn(this.env, "rep_open_docs");
        }
        return super.openRecord(...arguments);
    },
    openList() {
        if (!can("rep_open_docs")) {
            return warn(this.env, "rep_open_docs");
        }
        return super.openList(...arguments);
    },
});
''' % {'msg': json.dumps(msg, ensure_ascii=False, indent=4)})

w(D + '/static/src/report_permissions.xml', '''<?xml version="1.0" encoding="UTF-8"?>
<templates xml:space="preserve">
    <!-- 20_501_reports_permissions: home button / home page (1102 + 1114), export items (1111 / 1112), notice (1101) -->
    <t t-inherit="20_500_reports_dashboard.Page" t-inherit-mode="extension">
        <xpath expr="//nav[hasclass('o_odo20_rep_nav')]/button[1]" position="attributes">
            <attribute name="t-if">this.odo20HasHome !== false</attribute>
        </xpath>
        <xpath expr="//div[hasclass('o_odo20_rep_actions')]" position="attributes">
            <attribute name="t-if">!this.state.section and this.odo20HasHome !== false</attribute>
        </xpath>
        <xpath expr="//div[hasclass('o_odo20_rep_actions')]/Dropdown" position="attributes">
            <attribute name="t-if">this.odo20Can('rep_export_xlsx') or this.odo20Can('rep_export_pdf')</attribute>
        </xpath>
        <xpath expr="//div[hasclass('o_odo20_rep_actions')]//DropdownItem[1]" position="attributes">
            <attribute name="t-if">this.odo20Can('rep_export_xlsx')</attribute>
        </xpath>
        <xpath expr="//div[hasclass('o_odo20_rep_actions')]//DropdownItem[2]" position="attributes">
            <attribute name="t-if">this.odo20Can('rep_export_pdf')</attribute>
        </xpath>
        <xpath expr="//div[hasclass('o_odo20_rep_actions')]//DropdownItem[3]" position="attributes">
            <attribute name="t-if">this.odo20Can('rep_export_pdf')</attribute>
        </xpath>
        <xpath expr="//t[@t-elif='this.currentSection']" position="after">
            <t t-elif="this.odo20Notice">
                <div class="o_odo20_rep_msg o_odo20_rep_msg_error"><i class="fa fa-lock"/> <t t-out="this.odo20Notice"/></div>
            </t>
        </xpath>
    </t>
    <t t-inherit="20_500_reports_dashboard.ReportView" t-inherit-mode="extension">
        <xpath expr="//div[hasclass('o_odo20_rv_actions')]/Dropdown" position="attributes">
            <attribute name="t-if">this.odo20Can('rep_export_xlsx') or this.odo20Can('rep_export_pdf')</attribute>
        </xpath>
        <xpath expr="//div[hasclass('o_odo20_rv_actions')]//DropdownItem[1]" position="attributes">
            <attribute name="t-if">this.odo20Can('rep_export_xlsx')</attribute>
        </xpath>
        <xpath expr="//div[hasclass('o_odo20_rv_actions')]//DropdownItem[2]" position="attributes">
            <attribute name="t-if">this.odo20Can('rep_export_pdf')</attribute>
        </xpath>
        <xpath expr="//div[hasclass('o_odo20_rv_actions')]//DropdownItem[3]" position="attributes">
            <attribute name="t-if">this.odo20Can('rep_export_pdf')</attribute>
        </xpath>
    </t>
</templates>
''')

w(D + '/__manifest__.py', '''# -*- coding: utf-8 -*-
{
    'name': 'Permissions: Reports',
    'summary': 'Permissions tab "Reports": the reports page, each section, each report, Excel / PDF export, margin, own documents only, opening documents',
    'description': 'Numbered permissions 1101-1115 and one permission per report (from 1121) for the reports page (20_500_reports_dashboard).',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Hidden',
    'version': '20.0.1.0.1',
    'depends': ['20_001_base', '20_002_permissions', '20_500_reports_dashboard'],
    'data': [
        'security/groups.xml',
        'data/section.xml',
        'data/fields.xml',
        'data/catalog.xml',
        'views/users_page.xml',
        'data/menus.xml',
        'data/cleanup.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_501_reports_permissions/static/src/report_permissions.js',
            '20_501_reports_permissions/static/src/report_permissions.xml',
        ],
    },
    'installable': True,
    'application': False,
}
''')
w(D + '/data/cleanup.xml', cleanup_xml(MOD, D))
if not os.path.exists(os.path.join(os.path.dirname(__file__), 'perm_docs', MOD + '.md')):
    w(os.path.join(os.path.dirname(__file__), 'perm_docs', MOD + '.md'), '# placeholder\n')
finish(MOD, D)
json.dump([[n, c, a] for n, c, s_, l, a, e, p in SPECS], open('/tmp/repdefs/specs.json', 'w'), ensure_ascii=False)
print('written', D, len(SPECS), 'permissions, last', num - 1)
