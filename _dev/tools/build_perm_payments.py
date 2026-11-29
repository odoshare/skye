"""Generates skye20/mods/20_376_voucher_permissions (permissions tab "Payments", 801-811)."""
import os, sys, shutil
sys.path.insert(0, os.path.dirname(__file__))
from permgen import *

MOD = '20_376_voucher_permissions'
D = '/home/claude/skye20/mods/' + MOD
SEC = 'pay'
AP = 'account.payment'
SPECS = [
    (801, 'pay_access', SEC, 'general', 'الدخول للسندات (سندات القبض والصرف)', 'Access the payments (receipts and payment vouchers)', AP + ':read'),
    (802, 'pay_in_create', SEC, 'general', 'إنشاء سند قبض', 'Create a receipt', AP + ':create'),
    (803, 'pay_out_create', SEC, 'general', 'إنشاء سند صرف', 'Create a payment voucher', AP + ':create'),
    (804, 'pay_edit', SEC, 'general', 'تعديل السند (المسودة)', 'Edit a payment (draft)', AP + ':write'),
    (805, 'pay_post', SEC, 'general', 'اعتماد (تأكيد) السند', 'Confirm a payment', AP + ':write'),
    (806, 'pay_send', SEC, 'general', 'إرسال وطباعة السند', 'Send and print the payment', AP + ':read'),
    (807, 'pay_cancel', SEC, 'custom', 'إلغاء السند أو رفضه', 'Cancel or reject a payment', AP + ':write'),
    (808, 'pay_draft', SEC, 'custom', 'إعادة السند المعتمد إلى مسودة', 'Reset a confirmed payment to draft', AP + ':write'),
    (809, 'pay_delete', SEC, 'custom', 'حذف مسودات السندات', 'Delete draft payments', AP + ':unlink'),
    (810, 'pay_all_docs', SEC, 'custom', 'مشاهدة سندات المستخدمين الآخرين (بدونها: سنداته فقط)', 'See the payments of other users (without it: only his own)', AP + ':read'),
    (811, 'pay_date', SEC, 'custom', 'تسجيل السند بتاريخ غير تاريخ اليوم (سابق أو لاحق)', 'Record a payment on another date than today (earlier or later)', AP + ':write'),
]
FLAGS = ['pay_edit', 'pay_post', 'pay_send', 'pay_cancel', 'pay_draft', 'pay_date']

if os.path.exists(D):
    shutil.rmtree(D)
os.makedirs(D)
w(D + '/security/groups.xml', groups_xml(MOD, 'Payments', SPECS))
w(D + '/data/catalog.xml', catalog_xml(MOD, SPECS))
w(D + '/data/flags.xml', flags_xml(MOD, 'account.model_account_payment', FLAGS))
w(D + '/views/users_page.xml', page_xml(MOD, SEC, 'Payments'))
w(D + '/i18n/ar.po', po_file(MOD, 'Payments', 'المدفوعات'))

R = [HEAD, '    <!-- Restrictions (AND-ed for every user, portal users not concerned): 801 no payment at all, 810 only his own -->\n']
R.append(restrict('restrict_pay_access', 'Permissions 801: payments', 'account.model_account_payment', 'crud',
                  "[(1, '=', 1)] if (%s) else [('id', '=', 0)]" % gate(MOD, 'pay_access')))
R.append(restrict('restrict_pay_own', 'Permissions 810: own payments', 'account.model_account_payment', 'crud',
                  "[(1, '=', 1)] if (%s) else [('create_uid', '=', user.id)]" % gate(MOD, 'pay_all_docs')))
R.append(FOOT)
w(D + '/security/restrictions.xml', ''.join(R))

F = lambda f: 'account.field_account_payment__' + f
EDIT_FIELDS = [F(f) for f in ('partner_id', 'amount', 'journal_id', 'memo', 'payment_method_line_id', 'currency_id', 'partner_bank_id', 'payment_type')]
RU = [HEAD, '    <!-- Server-side checks on the payments (also those made by "Register Payment" on an invoice) -->\n']
RU.append(rule(MOD, 'pay_create', 'create payments', 'account.model_account_payment', 'on_create', '''
today = datetime.datetime.now(timezone(user.tz or 'UTC')).date()
for rec in records:
    code = 'pay_in_create' if rec.payment_type == 'inbound' else 'pay_out_create'
    if not ok(code):
        deny(code)
    if rec.date and rec.date != today and not ok('pay_date'):
        deny('pay_date', ' (%s)' % rec.date)
'''))
RU.append(rule(MOD, 'pay_edit', 'edit payments', 'account.model_account_payment', 'on_write', '''
if not ok('pay_edit'):
    for rec in records:
        if rec.create_date != rec.write_date:
            deny('pay_edit', ' (%s)' % rec.display_name)
''', EDIT_FIELDS, "[('state', '=', 'draft')]", "[('state', '=', 'draft')]"))
RU.append(rule(MOD, 'pay_date', 'change the date', 'account.model_account_payment', 'on_write', '''
today = datetime.datetime.now(timezone(user.tz or 'UTC')).date()
if not ok('pay_date'):
    for rec in records:
        if rec.date and rec.date != today:
            deny('pay_date', ' (%s)' % rec.date)
''', [F('date')]))
RU.append(rule(MOD, 'pay_post', 'confirm payments', 'account.model_account_payment', 'on_write', '''
if not ok('pay_post'):
    deny('pay_post')
''', [F('state')], "[('state', '=', 'draft')]", "[('state', 'in', ['in_process', 'paid'])]"))
RU.append(rule(MOD, 'pay_cancel', 'cancel / reject payments', 'account.model_account_payment', 'on_write', '''
if not ok('pay_cancel'):
    deny('pay_cancel')
''', [F('state')], "[('state', 'not in', ['canceled', 'rejected'])]", "[('state', 'in', ['canceled', 'rejected'])]"))
RU.append(rule(MOD, 'pay_draft', 'reset to draft', 'account.model_account_payment', 'on_write', '''
if not ok('pay_draft'):
    deny('pay_draft')
''', [F('state')], "[('state', '!=', 'draft')]", "[('state', '=', 'draft')]"))
RU.append(rule(MOD, 'pay_unlink', 'delete payments', 'account.model_account_payment', 'on_unlink', '''
if not ok('pay_delete'):
    deny('pay_delete')
'''))
RU.append(FOOT)
w(D + '/data/rules.xml', ''.join(RU))


def att(xp, name, cond):
    return '''            <xpath expr="%s" position="attributes">
                <attribute name="%s" add="%s" separator=" or "/>
            </xpath>
''' % (escape(xp), name, escape(cond))


fl = lambda c: 'x_odo20_can_' + c
V = [HEAD, '''    <!-- Payment form: hide / lock what the current user may not use -->
    <record id="view_payment_form_%s" model="ir.ui.view">
        <field name="name">account.payment.form.%s</field>
        <field name="model">account.payment</field>
        <field name="inherit_id" ref="account.view_account_payment_form"/>
        <field name="arch" type="xml">
            <xpath expr="//header" position="inside">
%s            </xpath>
''' % (MOD, MOD, ''.join('                <field name="%s" invisible="1"/>\n' % fl(f) for f in FLAGS))]
V.append(att("//header/button[@name='action_post']", 'invisible', 'not %s' % fl('pay_post')))
V.append(att("//header/button[@name='action_draft']", 'invisible', 'not %s' % fl('pay_draft')))
V.append(att("//header/button[@name='action_cancel']", 'invisible', 'not %s' % fl('pay_cancel')))
V.append(att("//header/button[@name='action_reject']", 'invisible', 'not %s' % fl('pay_cancel')))
V.append(att("//header/button[@name='mark_as_sent']", 'invisible', 'not %s' % fl('pay_send')))
for f in ('partner_id', 'amount', 'journal_id', 'memo', 'payment_method_line_id', 'partner_bank_id'):
    V.append(att("//field[@name='%s']" % f, 'readonly', "id and state == 'draft' and not %s" % fl('pay_edit')))
V.append(att("//field[@name='date']", 'readonly', 'not %s' % fl('pay_date')))
V.append('''        </field>
    </record>
''')
V.append(FOOT)
w(D + '/views/payment_views.xml', ''.join(V))

w(D + '/__manifest__.py', '''# -*- coding: utf-8 -*-
{
    'name': 'Permissions: Payments',
    'summary': 'Permissions tab "Payments": access, receipts, payment vouchers, edit, confirm, send, cancel, reset, delete, own payments, date',
    'description': 'Numbered permissions 801-811 of the Payments section, enforced on the server (rules and restrictions).',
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
        'views/users_page.xml',
        'views/payment_views.xml',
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
