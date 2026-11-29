"""Generates the invoice permission tabs from one description:
   python3 build_perm_invoice.py si   -> 20_201_invoice_permissions     (Sales invoices, 301-316)
   python3 build_perm_invoice.py pb   -> 20_276_bill_permissions (Purchase invoices, 401-416)"""
import os, sys, shutil
sys.path.insert(0, os.path.dirname(__file__))
from permgen import *

K = sys.argv[1]
if K == 'si':
    MOD, SEC, N0 = '20_201_invoice_permissions', 'si', 300
    TYPES, INV, REF = ('out_invoice', 'out_refund', 'out_receipt'), ('out_invoice', 'out_receipt'), 'out_refund'
    PAGE_EN, PAGE_AR, WHO = 'Sales Invoices', 'فواتير المبيعات', 'Sales invoices'
    A = dict(doc='فواتير المبيعات', doc_en='sales invoices', refund='المرتجعات (الإشعارات الدائنة)', refund_en='sales returns (credit notes)',
             pay='تسجيل تحصيل على الفاتورة', pay_en='Register a payment received on the invoice',
             price='تغيير سعر البيع في البنود (بدونها: السعر ثابت على سعر المنتج)', price_en='Change the sales price on the lines (without it: the product price is fixed)',
             linkf='sale_line_ids', dep="'sale'")
else:
    MOD, SEC, N0 = '20_276_bill_permissions', 'pb', 400
    TYPES, INV, REF = ('in_invoice', 'in_refund', 'in_receipt'), ('in_invoice', 'in_receipt'), 'in_refund'
    PAGE_EN, PAGE_AR, WHO = 'Purchase Invoices', 'فواتير المشتريات', 'Purchase invoices'
    A = dict(doc='فواتير المشتريات', doc_en='purchase invoices', refund='مرتجعات المشتريات (الإشعارات المدينة)', refund_en='purchase returns (refunds)',
             pay='تسجيل سداد على الفاتورة', pay_en='Register a payment made on the bill',
             price='تغيير سعر الشراء في البنود (بدونها: السعر ثابت على سعر التكلفة)', price_en='Change the purchase price on the lines (without it: the cost is fixed)',
             linkf='purchase_line_id', dep="'purchase'")
P = SEC + '_'
AM = 'account.move'
SPECS = [
    (N0 + 1, P + 'access', SEC, 'general', 'الدخول لقسم %s' % A['doc'], 'Access the %s' % A['doc_en'], AM + ':read'),
    (N0 + 2, P + 'create', SEC, 'general', 'إنشاء %s' % A['doc'], 'Create %s' % A['doc_en'], AM + ':create'),
    (N0 + 3, P + 'edit', SEC, 'general', 'تعديل %s (المسودة)' % A['doc'], 'Edit %s (draft)' % A['doc_en'], AM + ':write'),
    (N0 + 4, P + 'post', SEC, 'general', 'اعتماد (ترحيل) %s' % A['doc'], 'Post (confirm) %s' % A['doc_en'], AM + ':write'),
    (N0 + 5, P + 'send', SEC, 'general', 'إرسال وطباعة', 'Send & print', AM + ':read'),
    (N0 + 6, P + 'pay', SEC, 'general', A['pay'], A['pay_en'], 'account.payment:create'),
    (N0 + 7, P + 'refund_create', SEC, 'general', 'إنشاء %s' % A['refund'], 'Create %s' % A['refund_en'], AM + ':create'),
    (N0 + 8, P + 'refund_edit', SEC, 'custom', 'تعديل %s (المسودة)' % A['refund'], 'Edit %s (draft)' % A['refund_en'], AM + ':write'),
    (N0 + 9, P + 'refund_post', SEC, 'custom', 'اعتماد (ترحيل) %s' % A['refund'], 'Post %s' % A['refund_en'], AM + ':write'),
    (N0 + 10, P + 'draft', SEC, 'custom', 'إعادة الفاتورة المعتمدة إلى مسودة', 'Reset a posted invoice to draft', AM + ':write'),
    (N0 + 11, P + 'cancel', SEC, 'custom', 'إلغاء الفواتير', 'Cancel invoices', AM + ':write'),
    (N0 + 12, P + 'delete', SEC, 'custom', 'حذف المسودات', 'Delete drafts', AM + ':unlink'),
    (N0 + 13, P + 'all_docs', SEC, 'custom', 'مشاهدة مستندات المستخدمين الآخرين (بدونها: مستنداته فقط)', 'See the documents of other users (without it: only his own)', AM + ':read'),
    (N0 + 14, P + 'price', SEC, 'custom', A['price'], A['price_en'], AM + ':write'),
    (N0 + 15, P + 'discount', SEC, 'custom', 'إعطاء خصم في البنود', 'Give a discount on the lines', AM + ':write'),
    (N0 + 16, P + 'tax', SEC, 'custom', 'تغيير الضرائب في البنود (إضافة أو حذف أو استبدال)', 'Change the taxes on the lines (add, remove or replace)', AM + ':write'),
]
C = lambda c: P + c
FLAGS = [C(c) for c in ('edit', 'post', 'send', 'pay', 'refund_create', 'refund_edit', 'refund_post', 'draft', 'cancel', 'price', 'discount', 'tax')]

D = '/home/claude/skye20/mods/' + MOD
if os.path.exists(D):
    shutil.rmtree(D)
os.makedirs(D)
w(D + '/security/groups.xml', groups_xml(MOD, WHO, SPECS))
w(D + '/data/catalog.xml', catalog_xml(MOD, SPECS))
w(D + '/data/flags.xml', flags_xml(MOD, 'account.model_account_move', FLAGS))
w(D + '/views/users_page.xml', page_xml(MOD, SEC, PAGE_EN))
w(D + '/i18n/ar.po', po_file(MOD, PAGE_EN, PAGE_AR))

# ---------------------------------------------------------------- restrictions (only these move types are concerned)
T = repr(list(TYPES))
own = "['|', ('move_type', 'not in', %s), '|', ('invoice_user_id', '=', user.id), ('create_uid', '=', user.id)]" % T
R = [HEAD, '    <!-- Restrictions on %s only (AND-ed for every user, portal users not concerned):\n'
     '         %d no access to them at all, %d only his own (salesperson / buyer or creator) -->\n' % (T, N0 + 1, N0 + 13)]
R.append(restrict('restrict_%s_access' % SEC, 'Permissions %d: %s' % (N0 + 1, WHO), 'account.model_account_move', 'crud',
                  "[(1, '=', 1)] if (%s) else [('move_type', 'not in', %s)]" % (gate(MOD, C('access')), T)))
R.append(restrict('restrict_%s_own' % SEC, 'Permissions %d: own %s' % (N0 + 13, WHO), 'account.model_account_move', 'crud',
                  "[(1, '=', 1)] if (%s) else %s" % (gate(MOD, C('all_docs')), own)))
R.append(FOOT)
w(D + '/security/restrictions.xml', ''.join(R))

# ---------------------------------------------------------------- server rules
F = lambda f: 'account.field_account_move__' + f
DOC_FIELDS = [F(f) for f in ('partner_id', 'invoice_line_ids', 'invoice_date', 'invoice_date_due', 'invoice_payment_term_id',
                             'ref', 'narration', 'journal_id', 'currency_id', 'delivery_date')]
TY = "('move_type', 'in', %s)" % T
RU = [HEAD, '    <!-- Server-side checks on %s: the operation is refused with the permission number -->\n' % T]
RU.append(rule(MOD, 'mv_create', 'create', 'account.model_account_move', 'on_create', '''
for rec in records:
    if rec.move_type in %(inv)r and not ok('%(p)screate'):
        deny('%(p)screate')
    if rec.move_type == %(ref)r and not ok('%(p)srefund_create'):
        deny('%(p)srefund_create')
''' % dict(inv=INV, ref=REF, p=P), None, None, "[%s]" % TY))
RU.append(rule(MOD, 'mv_edit', 'edit drafts', 'account.model_account_move', 'on_write', '''
for rec in records:
    code = '%(p)srefund_edit' if rec.move_type == %(ref)r else '%(p)sedit'
    if not ok(code):
        deny(code)
''' % dict(ref=REF, p=P), DOC_FIELDS, "[('state', '=', 'draft'), %s]" % TY, "[('state', '=', 'draft')]"))
RU.append(rule(MOD, 'mv_post', 'post', 'account.model_account_move', 'on_write', '''
for rec in records:
    code = '%(p)srefund_post' if rec.move_type == %(ref)r else '%(p)spost'
    if not ok(code):
        deny(code)
''' % dict(ref=REF, p=P), [F('state')], "[('state', '=', 'draft'), %s]" % TY, "[('state', '=', 'posted')]"))
RU.append(rule(MOD, 'mv_draft', 'reset to draft', 'account.model_account_move', 'on_write', '''
if not ok('%(p)sdraft'):
    deny('%(p)sdraft')
''' % dict(p=P), [F('state')], "[('state', 'in', ['posted', 'cancel']), %s]" % TY, "[('state', '=', 'draft')]"))
RU.append(rule(MOD, 'mv_cancel', 'cancel', 'account.model_account_move', 'on_write', '''
if not ok('%(p)scancel'):
    deny('%(p)scancel')
''' % dict(p=P), [F('state')], "[('state', '!=', 'cancel'), %s]" % TY, "[('state', '=', 'cancel')]"))
RU.append(rule(MOD, 'mv_unlink', 'delete drafts', 'account.model_account_move', 'on_unlink', '''
if not ok('%(p)sdelete'):
    deny('%(p)sdelete')
''' % dict(p=P), None, None, "[%s]" % TY))
RU.append(rule(MOD, 'mv_pay', 'register a payment', 'account.model_account_payment_register', 'on_create', '''
if not ok('%(p)spay'):
    for wiz in records:
        if wiz.line_ids.move_id.filtered(lambda m: m.move_type in %(t)r):
            deny('%(p)spay')
''' % dict(p=P, t=TYPES)))
RU.append(rule(MOD, 'line_values', 'price / discount / taxes of the lines', 'account.model_account_move_line', 'on_create_or_write', '''
# what Odoo itself gives the line (product price, product taxes with the fiscal position): a temporary line (new(),
# not saved) with the same invoice, product, quantity and unit. Not checked: lines coming from an order (their price
# comes from the order, checked there) and the lines of a return made from an invoice (copied from it).
check_price, check_disc, check_tax = not ok('%(p)sprice'), not ok('%(p)sdiscount'), not ok('%(p)stax')
if check_price or check_disc or check_tax:
    for line in records:
        move = line.move_id
        if move.move_type not in %(t)r or line.display_type != 'product' or not line.product_id:
            continue
        if line.%(link)s or move.reversed_entry_id:
            continue
        ref = env['account.move.line'].new({
            'move_id': move.id, 'display_type': 'product', 'product_id': line.product_id.id,
            'quantity': line.quantity, 'product_uom_id': line.product_uom_id.id, 'company_id': move.company_id.id,
        })
        name = ' (%%s)' %% line.product_id.display_name
        if check_price and move.currency_id.compare_amounts(line.price_unit, ref.price_unit) != 0:
            deny('%(p)sprice', name)
        if check_disc and abs((line.discount or 0.0) - (ref.discount or 0.0)) > 0.001:
            deny('%(p)sdiscount', name)
        if check_tax and set(line.tax_ids.ids) != set(ref.tax_ids.ids):
            deny('%(p)stax', name)
''' % dict(p=P, t=TYPES, link=A['linkf']), ['account.field_account_move_line__price_unit', 'account.field_account_move_line__discount',
                                            'account.field_account_move_line__tax_ids', 'account.field_account_move_line__product_id',
                                            'account.field_account_move_line__quantity']))
RU.append(FOOT)
w(D + '/data/rules.xml', ''.join(RU))

# ---------------------------------------------------------------- views (only on these move types)
MT = "move_type in %r" % (TYPES,)
MI = "move_type in %r" % (INV,)
MR = "move_type == %r" % REF


def hide(xp, cond):
    return '''            <xpath expr="%s" position="attributes">
                <attribute name="invisible" add="%s" separator=" or "/>
            </xpath>
''' % (escape(xp), escape(cond))


def lock(xp, cond):
    return '''            <xpath expr="%s" position="attributes">
                <attribute name="readonly" add="%s" separator=" or "/>
            </xpath>
''' % (escape(xp), escape(cond))


V = [HEAD, '''    <!-- %s: hide / lock what the current user may not use (the server rules refuse it in any other way) -->
    <record id="view_move_form_%s" model="ir.ui.view">
        <field name="name">account.move.form.%s</field>
        <field name="model">account.move</field>
        <field name="inherit_id" ref="account.view_move_form"/>
        <field name="arch" type="xml">
            <xpath expr="//header" position="inside">
%s            </xpath>
''' % (WHO, MOD, MOD, ''.join('                <field name="x_odo20_can_%s" invisible="1"/>\n' % f for f in FLAGS))]
fc = lambda c: 'x_odo20_can_' + P + c
V.append(hide("//header/button[@name='action_post'][1]", "(%s and not %s) or (%s and not %s)" % (MI, fc('post'), MR, fc('refund_post'))))
V.append(hide("//header/button[@name='action_post'][2]", "(%s and not %s) or (%s and not %s)" % (MI, fc('post'), MR, fc('refund_post'))))
for i in (1, 2):
    V.append(hide("//header/button[@name='action_invoice_sent'][%d]" % i, "%s and not %s" % (MT, fc('send'))))
    V.append(hide("//header/button[@name='action_print_pdf'][%d]" % i, "%s and not %s" % (MT, fc('send'))))
    V.append(hide("//header/button[@name='action_register_payment'][%d]" % i, "%s and not %s" % (MT, fc('pay'))))
V.append(hide("//header/button[@name='action_reverse']", "%s and not %s" % (MT, fc('refund_create'))))
V.append(hide("//header/button[@name='button_cancel'][2]", "%s and not %s" % (MT, fc('cancel'))))
V.append(hide("//header/button[@name='button_draft']", "%s and not %s" % (MT, fc('draft'))))
EDIT = "(%s and state == 'draft' and id and not %s) or (%s and state == 'draft' and id and not %s)" % (MI, fc('edit'), MR, fc('refund_edit'))
for xp in ("//field[@name='invoice_line_ids']", "//field[@name='invoice_payment_term_id']", "//field[@name='ref']"):
    V.append(lock(xp, EDIT))
V.append(lock("//field[@name='invoice_line_ids']/list/field[@name='price_unit']", "parent.%s and not parent.%s" % (MT.replace('move_type', 'parent.move_type').replace('parent.parent.', 'parent.'), fc('price')) if False else "not parent.%s" % fc('price')))
V.append(lock("//field[@name='invoice_line_ids']/list/field[@name='discount']", "not parent.%s" % fc('discount')))
V.append(lock("//field[@name='invoice_line_ids']/list/field[@name='tax_ids']", "not parent.%s" % fc('tax')))
V.append('''        </field>
    </record>
''')
V.append(FOOT)
w(D + '/views/move_views.xml', ''.join(V))

# the flags of the lines only matter on these move types: on the other documents they are always True
flags = open(D + '/data/flags.xml', encoding='utf-8').read()
flags = flags.replace("""for rec in self:
    rec['x_odo20_can_""", """for rec in self:
    rec['x_odo20_can_""")
import re
flags = re.sub(r"for rec in self:\n    rec\['(x_odo20_can_\w+)'\] = v",
               lambda m: "for rec in self:\n    rec['%s'] = v or rec.move_type not in %r" % (m.group(1), TYPES), flags)
w(D + '/data/flags.xml', flags)

w(D + '/__manifest__.py', '''# -*- coding: utf-8 -*-
{
    'name': 'Permissions: %(who)s',
    'summary': 'Permissions tab "%(who)s": access, create, edit, post, send, payment, returns, reset, cancel, delete, own documents, price, discount, taxes',
    'description': 'Numbered permissions %(a)d-%(b)d of the %(who)s, enforced on the server (rules and restrictions).',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Hidden',
    'version': '20.0.1.0.0',
    'depends': ['20_001_base', '20_002_permissions', 'account', %(dep)s],
    'data': [
        'security/groups.xml',
        'data/catalog.xml',
        'data/flags.xml',
        'security/restrictions.xml',
        'views/users_page.xml',
        'views/move_views.xml',
        'data/rules.xml',
        'data/cleanup.xml',
    ],
    'installable': True,
    'application': False,
}
''' % dict(who=WHO, a=N0 + 1, b=N0 + 16, dep=A['dep']))
w(D + '/data/cleanup.xml', cleanup_xml(MOD, D))
finish(MOD, D)
print('written', D)
