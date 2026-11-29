"""Generates skye20/mods/20_451_accounting_permissions (permissions tab "Accounts", 901-923)."""
import os, sys, shutil
sys.path.insert(0, os.path.dirname(__file__))
from permgen import *

MOD = '20_451_accounting_permissions'
D = '/home/claude/skye20/mods/' + MOD
SEC = 'account'
GU, GM, GR = 'group:account.group_account_user', 'group:account.group_account_manager', 'group:account.group_account_readonly'
SPECS = [
    (901, 'acc_access', SEC, 'general', 'الدخول للقيود اليومية وعناصر اليومية وشجرة الحسابات (القوائم)', 'Open journal entries, journal items and the chart of accounts (menus)', GR),
    (902, 'acc_entry_create', SEC, 'general', 'إنشاء قيد يومية يدوي', 'Create a manual journal entry', GU),
    (903, 'acc_entry_edit', SEC, 'general', 'تعديل القيد اليدوي (المسودة)', 'Edit a manual journal entry (draft)', GU),
    (904, 'acc_entry_post', SEC, 'general', 'ترحيل (اعتماد) القيد اليدوي', 'Post a manual journal entry', GU),
    (905, 'acc_reports', SEC, 'general', 'مشاهدة التقارير المالية (قائمة إعداد التقارير)', 'See the financial reports (Reporting menu)', GR),
    (906, 'acc_entry_reverse', SEC, 'custom', 'عكس القيد (إنشاء قيد عكسي)', 'Reverse an entry (create the reversal entry)', GU),
    (907, 'acc_entry_draft', SEC, 'custom', 'إعادة القيد المرحّل إلى مسودة', 'Reset a posted entry to draft', GU),
    (908, 'acc_entry_delete', SEC, 'custom', 'حذف مسودات القيود', 'Delete draft entries', GU),
    (909, 'acc_entry_all', SEC, 'custom', 'مشاهدة قيود المستخدمين الآخرين (بدونها: قيوده فقط)', 'See the entries of other users (without it: only his own)', GR),
    (910, 'acc_account_create', SEC, 'custom', 'إنشاء حساب جديد في شجرة الحسابات', 'Create a new account in the chart of accounts', 'account.account:create'),
    (911, 'acc_account_edit', SEC, 'custom', 'تعديل الحسابات الموجودة', 'Edit existing accounts', 'account.account:write'),
    (912, 'acc_account_delete', SEC, 'custom', 'حذف الحسابات', 'Delete accounts', 'account.account:unlink'),
    (913, 'acc_tax_create', SEC, 'custom', 'إنشاء ضريبة جديدة', 'Create a new tax', 'account.tax:create'),
    (914, 'acc_tax_edit', SEC, 'custom', 'تعديل الضرائب الموجودة', 'Edit existing taxes', 'account.tax:write'),
    (915, 'acc_tax_delete', SEC, 'custom', 'حذف الضرائب', 'Delete taxes', 'account.tax:unlink'),
    (916, 'acc_term_create', SEC, 'custom', 'إنشاء شرط دفع جديد', 'Create a new payment term', 'account.payment.term:create'),
    (917, 'acc_term_edit', SEC, 'custom', 'تعديل شروط الدفع الموجودة', 'Edit existing payment terms', 'account.payment.term:write'),
    (918, 'acc_term_delete', SEC, 'custom', 'حذف شروط الدفع', 'Delete payment terms', 'account.payment.term:unlink'),
    (919, 'acc_journal_create', SEC, 'custom', 'إنشاء دفتر يومية جديد (بنك أو صندوق أو غيره)', 'Create a new journal (bank, cash or other)', 'account.journal:create'),
    (920, 'acc_journal_edit', SEC, 'custom', 'تعديل دفاتر اليومية الموجودة', 'Edit existing journals', 'account.journal:write'),
    (921, 'acc_journal_delete', SEC, 'custom', 'حذف دفاتر اليومية', 'Delete journals', 'account.journal:unlink'),
    (922, 'acc_lock_date', SEC, 'custom', 'تغيير تواريخ الإقفال', 'Change the lock dates', GM),
]
FLAGS = ['acc_entry_edit', 'acc_entry_post', 'acc_entry_reverse', 'acc_entry_draft']
MENUS = {'acc_access': ['account.menu_action_move_journal_line_form', 'account.menu_action_account_moves_all', 'account.menu_action_account_form'],
         'acc_reports': ['account.menu_finance_reports']}

if os.path.exists(D):
    shutil.rmtree(D)
os.makedirs(D)
w(D + '/security/groups.xml', groups_xml(MOD, 'Accounts', SPECS))
w(D + '/data/catalog.xml', catalog_xml(MOD, SPECS))
# the flags matter only on manual entries: True on any other document (the invoice / payment tabs decide there)
import re
flags = flags_xml(MOD, 'account.model_account_move', FLAGS)
flags = re.sub(r"for rec in self:\n    rec\['(x_odo20_can_\w+)'\] = v",
               lambda m: "for rec in self:\n    rec['%s'] = v or rec.move_type != 'entry' or bool(rec.origin_payment_id or rec.statement_line_id)" % m.group(1), flags)
w(D + '/data/flags.xml', flags)
w(D + '/views/users_page.xml', page_xml(MOD, SEC, 'Accounts'))
w(D + '/i18n/ar.po', po_file(MOD, 'Accounts', 'الحسابات'))

w(D + '/data/menus.xml', HEAD + '''    <!-- 901 / 905: the accounting menus get (only) the hidden group of the permission; their parent menus keep
         the rights of the accounting app (Odoo's own groups of these menus are covered by the default ticks) -->
    <record id="action_menus" model="ir.actions.server">
        <field name="name">Permissions: accounting menus</field>
        <field name="model_id" ref="base.model_ir_ui_menu"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[
for code, xids in %r.items():
    g = env.ref('%s.g_' + code)
    for xid in xids:
        m = env.ref(xid, raise_if_not_found=False)
        if m and m.group_ids != g:
            m.sudo().write({'group_ids': [(6, 0, [g.id])]})
]]></field>
    </record>
    <function model="ir.actions.server" name="run" eval="[ref('action_menus')]"/>
''' % (MENUS, MOD) + FOOT)

# manual entry = an "entry" that does not come from a payment, a bank statement line, a cash basis tax or an exchange
# difference (and not from the stock valuation, when stock_account is installed)
MANUAL = '''def manual(m):
    if m.move_type != 'entry' or m.origin_payment_id or m.statement_line_id or m.tax_cash_basis_origin_move_id:
        return False
    if m.exchange_diff_partial_ids or m.journal_id == m.company_id.currency_exchange_journal_id:
        return False
    if 'stock_move_ids' in m and m.stock_move_ids:
        return False
    return True
'''
OWN = ("['|', '|', '|', '|', ('move_type', '!=', 'entry'), ('origin_payment_id', '!=', False), ('statement_line_id', '!=', False), "
       "('tax_cash_basis_origin_move_id', '!=', False), ('create_uid', '=', user.id)]")
w(D + '/security/restrictions.xml', HEAD + '''    <!-- 909: without it the user sees only the journal entries he made (payment / bank entries are not concerned) -->
''' + restrict('restrict_acc_entry_own', 'Permissions 909: own journal entries', 'account.model_account_move', 'r',
               "[(1, '=', 1)] if (%s) else %s" % (gate(MOD, 'acc_entry_all'), OWN)) + FOOT)

F = lambda f: 'account.field_account_move__' + f
RU = [HEAD, '    <!-- Server-side checks on MANUAL journal entries and on the accounting settings -->\n']
ENTRY = "[('move_type', '=', 'entry')]"
RU.append(rule(MOD, 'je_create', 'create manual entries', 'account.model_account_move', 'on_create', MANUAL + '''
# made from the journal entries screen (default_move_type = entry) or a reversal of an entry
for rec in records:
    if not manual(rec):
        continue
    if rec.reversed_entry_id:
        if not ok('acc_entry_reverse'):
            deny('acc_entry_reverse')
    elif env.context.get('default_move_type') == 'entry' and not ok('acc_entry_create'):
        deny('acc_entry_create')
''', None, None, ENTRY))
RU.append(rule(MOD, 'je_edit', 'edit manual entries', 'account.model_account_move', 'on_write', MANUAL + '''
if not ok('acc_entry_edit'):
    for rec in records:
        if manual(rec) and rec.create_date != rec.write_date:
            deny('acc_entry_edit', ' (%s)' % rec.display_name)
''', [F(f) for f in ('line_ids', 'date', 'ref', 'journal_id', 'partner_id', 'currency_id')],
    "[('state', '=', 'draft'), ('move_type', '=', 'entry')]", "[('state', '=', 'draft')]"))
RU.append(rule(MOD, 'je_post', 'post manual entries', 'account.model_account_move', 'on_write', MANUAL + '''
if not ok('acc_entry_post'):
    for rec in records:
        if manual(rec):
            deny('acc_entry_post', ' (%s)' % rec.display_name)
''', [F('state')], "[('state', '=', 'draft'), ('move_type', '=', 'entry')]", "[('state', '=', 'posted')]"))
RU.append(rule(MOD, 'je_draft', 'reset entries to draft', 'account.model_account_move', 'on_write', MANUAL + '''
if not ok('acc_entry_draft'):
    for rec in records:
        if manual(rec):
            deny('acc_entry_draft', ' (%s)' % rec.display_name)
''', [F('state')], "[('state', '=', 'posted'), ('move_type', '=', 'entry')]", "[('state', '=', 'draft')]"))
RU.append(rule(MOD, 'je_unlink', 'delete entries', 'account.model_account_move', 'on_unlink', MANUAL + '''
if not ok('acc_entry_delete'):
    for rec in records:
        if manual(rec):
            deny('acc_entry_delete', ' (%s)' % rec.display_name)
''', None, None, ENTRY))
# settings objects: create / edit / delete (records written in the same transaction as their creation = "create")
for key, model, label in (('account', 'account.model_account_account', 'accounts'), ('tax', 'account.model_account_tax', 'taxes'),
                          ('term', 'account.model_account_payment_term', 'payment terms'), ('journal', 'account.model_account_journal', 'journals')):
    RU.append(rule(MOD, 'o_%s_create' % key, 'create %s' % label, model, 'on_create', '''
if not ok('acc_%s_create'):
    deny('acc_%s_create')
''' % (key, key)))
    RU.append(rule(MOD, 'o_%s_edit' % key, 'edit %s' % label, model, 'on_write', '''
if not ok('acc_%(k)s_edit'):
    for rec in records:
        if rec.create_date == rec.write_date:
            # written while being created (same transaction) = part of "create"
            if not ok('acc_%(k)s_create'):
                deny('acc_%(k)s_create')
        else:
            deny('acc_%(k)s_edit', ' (%%s)' %% rec.display_name)
''' % {'k': key}))
    RU.append(rule(MOD, 'o_%s_unlink' % key, 'delete %s' % label, model, 'on_unlink', '''
if not ok('acc_%s_delete'):
    deny('acc_%s_delete')
''' % (key, key)))
RU.append(rule(MOD, 'lock_dates', 'change the lock dates', 'base.model_res_company', 'on_write', '''
if not ok('acc_lock_date'):
    deny('acc_lock_date')
''', ['account.field_res_company__' + f for f in ('fiscalyear_lock_date', 'tax_lock_date', 'sale_lock_date', 'purchase_lock_date', 'hard_lock_date')]))
RU.append(FOOT)
w(D + '/data/rules.xml', ''.join(RU))


def att(xp, name, cond):
    return '''            <xpath expr="%s" position="attributes">
                <attribute name="%s" add="%s" separator=" or "/>
            </xpath>
''' % (escape(xp), name, escape(cond))


fl = lambda c: 'x_odo20_can_' + c
V = [HEAD, '''    <!-- Journal entry form (manual entries): hide / lock what the current user may not use -->
    <record id="view_move_form_%s" model="ir.ui.view">
        <field name="name">account.move.form.%s</field>
        <field name="model">account.move</field>
        <field name="inherit_id" ref="account.view_move_form"/>
        <field name="arch" type="xml">
            <xpath expr="//header" position="inside">
%s            </xpath>
''' % (MOD, MOD, ''.join('                <field name="%s" invisible="1"/>\n' % fl(f) for f in FLAGS))]
V.append(att("//header/button[@name='action_post'][1]", 'invisible', "move_type == 'entry' and not %s" % fl('acc_entry_post')))
V.append(att("//header/button[@name='action_post'][2]", 'invisible', "move_type == 'entry' and not %s" % fl('acc_entry_post')))
V.append(att("//header/button[@name='button_draft']", 'invisible', "move_type == 'entry' and not %s" % fl('acc_entry_draft')))
V.append(att("//header/button[@name='%(account.action_view_account_move_reversal)d']", 'invisible', 'not %s' % fl('acc_entry_reverse')))
V.append(att("//field[@name='line_ids']", 'readonly', "move_type == 'entry' and id and state == 'draft' and not %s" % fl('acc_entry_edit')))
V.append('''        </field>
    </record>
''')
V.append(FOOT)
w(D + '/views/move_views.xml', ''.join(V))

w(D + '/__manifest__.py', '''# -*- coding: utf-8 -*-
{
    'name': 'Permissions: Accounts',
    'summary': 'Permissions tab "Accounts": journal entries (create, edit, post, reverse, reset, delete, own), chart of accounts, taxes, payment terms, journals, reports, lock dates',
    'description': 'Numbered permissions 901-922 of the Accounts section, enforced on the server (rules and restrictions).',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Hidden',
    'version': '20.0.1.0.0',
    'depends': ['20_001_base', '20_002_permissions', 'account'],
    'data': [
        'security/groups.xml',
        'data/catalog.xml',
        'data/flags.xml',
        'security/restrictions.xml',
        'data/menus.xml',
        'views/users_page.xml',
        'views/move_views.xml',
        'data/rules.xml',
        'data/cleanup.xml',
    ],
    'installable': True,
    'application': False,
}
''')
w(D + '/data/cleanup.xml', cleanup_xml(MOD, D))
finish(MOD, D)
print('written', D)
