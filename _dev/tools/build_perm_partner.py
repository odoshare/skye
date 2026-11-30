"""Generates the partner permission tabs from one description:
   python3 build_perm_partner.py cust -> 20_326_customer_permissions (Customers, 601-610)
   python3 build_perm_partner.py vend -> 20_351_vendor_permissions   (Vendors, 701-710)
The permissions concern only the partners of that kind (customer_rank > 0 / supplier_rank > 0)."""
import os, sys, shutil
sys.path.insert(0, os.path.dirname(__file__))
from permgen import *

K = sys.argv[1]
RP = 'res.partner'
if K == 'cust':
    MOD, SEC, N0, P = '20_326_customer_permissions', 'customer', 600, 'cust_'
    RANK, MODE, WHO, PAGE_AR = 'customer_rank', 'customer', 'Customers', 'العملاء'
    AR, ARS, EN, ENS = 'العملاء', 'العميل', 'customers', 'customer'
    TERMS, ACC = 'property_payment_term_id', 'property_account_receivable_id'
    OWN = "['|', '|', ('customer_rank', '=', 0), ('user_id', '=', user.id), ('create_uid', '=', user.id)]"
    OWN_AR, OWN_EN = 'مشاهدة كل العملاء (بدونها: عملاؤه فقط، الذين هو مندوبهم أو الذين أنشأهم)', 'See all customers (without it: only his own, where he is the salesperson or the creator)'
    MENUS = ['sale.res_partner_menu', 'account.menu_account_customer']
    EXTRA = [(N0 + 10, P + 'pricelist', 'custom', 'تغيير قائمة الأسعار للعميل', 'Change the pricelist of the customer', 'product.pricelist:read', 'property_product_pricelist', 'product.field_res_partner__property_product_pricelist')]
else:
    MOD, SEC, N0, P = '20_351_vendor_permissions', 'vendor', 700, 'vend_'
    RANK, MODE, WHO, PAGE_AR = 'supplier_rank', 'supplier', 'Vendors', 'الموردين'
    AR, ARS, EN, ENS = 'الموردين', 'المورد', 'vendors', 'vendor'
    TERMS, ACC = 'property_supplier_payment_term_id', 'property_account_payable_id'
    OWN = "['|', ('supplier_rank', '=', 0), ('create_uid', '=', user.id)]"
    OWN_AR, OWN_EN = 'مشاهدة كل الموردين (بدونها: الموردون الذين أنشأهم فقط)', 'See all vendors (without it: only those he created)'
    MENUS = ['account.menu_account_supplier', 'purchase.menu_procurement_management_supplier_name']
    EXTRA = []
SPECS = [
    (N0 + 1, P + 'access', SEC, 'general', 'الدخول لشاشة %s (القوائم)' % AR, 'Open the %s screens (menus)' % EN, RP + ':read'),
    (N0 + 2, P + 'create', SEC, 'general', 'إضافة %s جديد' % ARS, 'Add a new %s' % ENS, RP + ':create'),
    (N0 + 3, P + 'edit', SEC, 'general', 'تعديل بيانات %s (الاسم والعنوان والرقم الضريبي والتواصل)' % AR, 'Edit %s data (name, address, VAT, contact)' % ENS, RP + ':write'),
    (N0 + 4, P + 'all', SEC, 'custom', OWN_AR, OWN_EN, RP + ':read'),
    (N0 + 5, P + 'archive', SEC, 'custom', 'أرشفة %s وإلغاء أرشفتهم' % AR, 'Archive and unarchive %s' % EN, RP + ':write'),
    (N0 + 6, P + 'delete', SEC, 'custom', 'حذف %s' % AR, 'Delete %s' % EN, RP + ':unlink'),
    (N0 + 7, P + 'terms', SEC, 'custom', 'تغيير شروط الدفع لل%s' % ARS[2:], 'Change the payment terms of the %s' % ENS, RP + ':write'),
    (N0 + 8, P + 'accounts', SEC, 'custom', 'تغيير الحساب المحاسبي لل%s' % ARS[2:], 'Change the accounting account of the %s' % ENS, 'group:account.group_account_manager'),
    (N0 + 9, P + 'balance', SEC, 'custom', 'مشاهدة رصيد %s ومعاملاته' % ARS, 'See the balance and the transactions of the %s' % ENS, 'account.move:read'),
] + [(n, c, SEC, l, a, e, pr) for n, c, l, a, e, pr, f, ref in EXTRA]
FLAGS = [P + c for c in ('edit', 'archive', 'terms', 'accounts', 'balance')] + [c for n, c, l, a, e, pr, f, ref in EXTRA]

D = '/home/claude/skye20/mods/' + MOD
if os.path.exists(D):
    shutil.rmtree(D)
os.makedirs(D)
w(D + '/security/groups.xml', groups_xml(MOD, WHO, SPECS))
w(D + '/data/catalog.xml', catalog_xml(MOD, SPECS))
# flags: True on the partners that are not of this kind (another tab decides for them)
flags = flags_xml(MOD, 'base.model_res_partner', FLAGS)
import re
flags = re.sub(r"for rec in self:\n    rec\['(x_odo20_can_\w+)'\] = v",
               lambda m: "for rec in self:\n    rec['%s'] = v or not rec.%s" % (m.group(1), RANK), flags)
w(D + '/data/flags.xml', flags)
w(D + '/views/users_page.xml', page_xml(MOD, SEC, WHO))
w(D + '/i18n/ar.po', po_file(MOD, WHO, PAGE_AR))

w(D + '/security/restrictions.xml', HEAD + '''    <!-- %d: without it the user sees only his own %s (AND-ed for every user; portal users not concerned;
         the other partners - companies, contacts, users, the other kind - are not concerned) -->
''' % (N0 + 4, EN) + restrict('restrict_%s_own' % SEC, 'Permissions %d: own %s' % (N0 + 4, EN), 'base.model_res_partner', 'crud',
                            "[(1, '=', 1)] if (%s) else %s" % (gate(MOD, P + 'all'), OWN)) + FOOT)

w(D + '/data/menus.xml', HEAD + '''    <!-- %d: the %s menus get (only) the hidden group g_%saccess; the parent menus keep the rights of their app -->
    <record id="action_menus" model="ir.actions.server">
        <field name="name">Permissions: %s menus</field>
        <field name="model_id" ref="base.model_ir_ui_menu"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[
g = env.ref('%s.g_%saccess')
for xid in %r:
    m = env.ref(xid, raise_if_not_found=False)
    if m and m.group_ids != g:
        m.sudo().write({'group_ids': [(6, 0, [g.id])]})
]]></field>
    </record>
    <function model="ir.actions.server" name="run" eval="[ref('action_menus')]"/>
''' % (N0 + 1, EN, P, EN, MOD, P, MENUS) + FOOT)

# ---------------------------------------------------------------- server rules (only partners of this kind)
F = lambda f: 'base.field_res_partner__' + f
EDIT_FIELDS = [F(f) for f in ('name', 'vat', 'street', 'street2', 'city', 'state_id', 'zip', 'country_id', 'phone', 'email',
                              'website', 'category_id', 'parent_id', 'comment', 'is_company')]
IS = "rec.%s > 0" % RANK
RU = [HEAD, '    <!-- Server-side checks on the %s (%s > 0) -->\n' % (EN, RANK)]
RU.append(rule(MOD, 'p_create', 'add %s' % EN, 'base.model_res_partner', 'on_create', '''
if not ok('%(p)screate'):
    for rec in records:
        if %(is)s or env.context.get('res_partner_search_mode') == %(mode)r:
            deny('%(p)screate')
''' % {'p': P, 'is': IS, 'mode': MODE}))
just = "rec.create_date == rec.write_date and ok('%screate')" % P
RU.append(rule(MOD, 'p_edit', 'edit %s' % EN, 'base.model_res_partner', 'on_write', '''
if not ok('%(p)sedit'):
    for rec in records:
        if %(is)s and not (%(just)s):
            deny('%(p)sedit', ' (%%s)' %% rec.display_name)
''' % {'p': P, 'is': IS, 'just': just}, EDIT_FIELDS))
RU.append(rule(MOD, 'p_archive', 'archive %s' % EN, 'base.model_res_partner', 'on_write', '''
if not ok('%(p)sarchive'):
    for rec in records:
        if %(is)s:
            deny('%(p)sarchive', ' (%%s)' %% rec.display_name)
''' % {'p': P, 'is': IS}, [F('active')]))
RU.append(rule(MOD, 'p_unlink', 'delete %s' % EN, 'base.model_res_partner', 'on_unlink', '''
if not ok('%(p)sdelete'):
    for rec in records:
        if %(is)s:
            deny('%(p)sdelete', ' (%%s)' %% rec.display_name)
''' % {'p': P, 'is': IS}))
RU.append(rule(MOD, 'p_terms', 'payment terms of %s' % EN, 'base.model_res_partner', 'on_write', '''
if not ok('%(p)sterms'):
    for rec in records:
        if %(is)s and not (%(just)s):
            deny('%(p)sterms', ' (%%s)' %% rec.display_name)
''' % {'p': P, 'is': IS, 'just': just}, ['account.field_res_partner__' + TERMS]))
RU.append(rule(MOD, 'p_accounts', 'accounting account of %s' % EN, 'base.model_res_partner', 'on_write', '''
if not ok('%(p)saccounts'):
    for rec in records:
        if %(is)s and not (%(just)s):
            deny('%(p)saccounts', ' (%%s)' %% rec.display_name)
''' % {'p': P, 'is': IS, 'just': just}, ['account.field_res_partner__' + ACC]))
for n, c, l, a, e, pr, f, ref in EXTRA:
    RU.append(rule(MOD, 'p_' + c, e, 'base.model_res_partner', 'on_write', '''
if not ok(%(c)r):
    for rec in records:
        if %(is)s and not (%(just)s):
            deny(%(c)r, ' (%%s)' %% rec.display_name)
''' % {'c': c, 'is': IS, 'just': just}, [ref]))
RU.append(FOOT)
w(D + '/data/rules.xml', ''.join(RU))


def att(xp, name, cond):
    return '''            <xpath expr="%s" position="attributes">
                <attribute name="%s" add="%s" separator=" or "/>
            </xpath>
''' % (escape(xp), name, escape(cond))


fl = lambda c: 'x_odo20_can_' + c
V = [HEAD, '''    <!-- Partner form: lock / hide what the current user may not use (only on partners of this kind; a partner
         being created stays editable) -->
    <record id="view_partner_form_%s" model="ir.ui.view">
        <field name="name">res.partner.form.%s</field>
        <field name="model">res.partner</field>
        <field name="inherit_id" ref="base.view_partner_form"/>
        <field name="arch" type="xml">
            <xpath expr="//sheet" position="inside">
%s            </xpath>
''' % (MOD, MOD, ''.join('                <field name="%s" invisible="1"/>\n' % fl(f) for f in FLAGS))]
for f in ('name', 'vat', 'street', 'street2', 'city', 'state_id', 'zip', 'country_id', 'phone', 'email', 'website', 'category_id'):
    V.append(att("//field[@name='%s']" % f, 'readonly', 'id and not %s' % fl(P + 'edit')))
# balance / transactions: Odoo's "Invoiced" button (total invoiced) of the partner
V.append(att("//button[@name='action_view_partner_invoices']", 'invisible', 'not %s' % fl(P + 'balance')))
V.append('''        </field>
    </record>
    <!-- Accounting tab of the partner: payment terms, account, pricelist -->
    <record id="view_partner_property_form_%s" model="ir.ui.view">
        <field name="name">res.partner.property.form.%s</field>
        <field name="model">res.partner</field>
        <field name="inherit_id" ref="account.view_partner_property_form"/>
        <field name="arch" type="xml">
            <xpath expr="//field[@name='%s']" position="before">
%s            </xpath>
''' % (MOD, MOD, TERMS, ''.join('                <field name="%s" invisible="1"/>\n' % fl(f) for f in FLAGS)))
V.append(att("//field[@name='%s']" % TERMS, 'readonly', 'id and not %s' % fl(P + 'terms')))
V.append(att("//field[@name='%s']" % ACC, 'readonly', 'id and not %s' % fl(P + 'accounts')))
for n, c, l, a, e, pr, f, ref in EXTRA:
    V.append(att("//field[@name='%s']" % f, 'readonly', 'id and not %s' % fl(c)))
V.append('''        </field>
    </record>
''')
V.append(FOOT)
w(D + '/views/partner_views.xml', ''.join(V))

w(D + '/__manifest__.py', '''# -*- coding: utf-8 -*-
{
    'name': 'Permissions: %(who)s',
    'summary': 'Permissions tab "%(who)s": screens, add, edit, own %(en)s only, archive, delete, payment terms, account, balance',
    'description': 'Numbered permissions %(a)d-%(b)d of the %(who)s section, enforced on the server (rules and restrictions).',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Hidden',
    'version': '20.0.1.0.0',
    'depends': ['20_001_base', '20_002_permissions', 'account'%(dep)s],
    'data': [
        'security/groups.xml',
        'data/catalog.xml',
        'data/flags.xml',
        'security/restrictions.xml',
        'data/menus.xml',
        'views/users_page.xml',
        'views/partner_views.xml',
        'data/rules.xml',
        'data/cleanup.xml',
    ],
    'installable': True,
    'application': False,
}
''' % dict(who=WHO, en=EN, a=N0 + 1, b=SPECS[-1][0], dep=", 'product'" if EXTRA else ''))
w(D + '/data/cleanup.xml', cleanup_xml(MOD, D))
finish(MOD, D)
print('written', D)
