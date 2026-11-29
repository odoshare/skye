"""Generates skye20/mods/20_151_sales_permissions (permissions tab "Sales")."""
import os, sys, shutil
sys.path.insert(0, os.path.dirname(__file__))
from permgen import *

MOD = '20_151_sales_permissions'
D = '/home/claude/skye20/mods/' + MOD
SEC = 'sale'
SPECS = [
    # (number, code, section, level, Arabic, English, usual Odoo right that ticks it by default)
    (101, 'sale_access', SEC, 'general', 'الدخول لقسم المبيعات (عروض الأسعار وأوامر البيع)', 'Access the Sales section (quotations and sales orders)', 'sale.order:read'),
    (102, 'sale_create', SEC, 'general', 'إنشاء عروض الأسعار', 'Create quotations', 'sale.order:create'),
    (103, 'sale_edit', SEC, 'general', 'تعديل عروض الأسعار', 'Edit quotations', 'sale.order:write'),
    (104, 'sale_confirm', SEC, 'general', 'اعتماد عرض السعر (تحويله إلى أمر بيع)', 'Confirm a quotation (turn it into a sales order)', 'sale.order:write'),
    (105, 'sale_send', SEC, 'general', 'إرسال عرض السعر بالبريد الإلكتروني', 'Send the quotation by e-mail', 'sale.order:read'),
    (106, 'sale_invoice', SEC, 'general', 'إنشاء الفاتورة من أمر البيع', 'Create the invoice from the sales order', 'account.move:create'),
    (107, 'sale_cancel', SEC, 'custom', 'إلغاء عروض الأسعار وأوامر البيع', 'Cancel quotations and sales orders', 'sale.order:write'),
    (108, 'sale_delete', SEC, 'custom', 'حذف عروض الأسعار', 'Delete quotations', 'sale.order:unlink'),
    (109, 'sale_all_docs', SEC, 'custom', 'مشاهدة مستندات المستخدمين الآخرين (بدونها: مستنداته فقط)', 'See the documents of other users (without it: only his own)', 'sale.order:read'),
    (110, 'sale_edit_confirmed', SEC, 'custom', 'تعديل أمر البيع بعد اعتماده', 'Edit a sales order after confirmation', 'sale.order:write'),
    (111, 'sale_draft', SEC, 'custom', 'إعادة الأمر الملغى إلى عرض سعر', 'Set a cancelled order back to quotation', 'sale.order:write'),
    (112, 'sale_price', SEC, 'custom', 'تغيير سعر البيع في البنود (بدونها: السعر ثابت على سعر المنتج)', 'Change the sales price on the lines (without it: the product price is fixed)', 'sale.order:write'),
    (113, 'sale_discount', SEC, 'custom', 'إعطاء خصم في البنود', 'Give a discount on the lines', 'sale.order:write'),
    (114, 'sale_tax', SEC, 'custom', 'تغيير الضرائب في البنود (إضافة أو حذف أو استبدال)', 'Change the taxes on the lines (add, remove or replace)', 'sale.order:write'),
    (115, 'sale_pl_show', SEC, 'custom', 'إظهار قائمة الأسعار في عرض السعر', 'Show the pricelist on the quotation', 'product.pricelist:read'),
    (116, 'sale_pl_change', SEC, 'custom', 'تغيير قائمة الأسعار في عرض السعر', 'Change the pricelist on the quotation', 'sale.order:write'),
    (117, 'sale_pl_create', SEC, 'custom', 'إنشاء قائمة أسعار جديدة', 'Create a new pricelist', 'product.pricelist:create'),
    (118, 'sale_pl_edit', SEC, 'custom', 'تعديل قوائم الأسعار الموجودة وقواعدها', 'Edit existing pricelists and their rules', 'product.pricelist:write'),
    (119, 'sale_pl_delete', SEC, 'custom', 'حذف قوائم الأسعار', 'Delete pricelists', 'product.pricelist:unlink'),
]
FLAGS = ['sale_edit', 'sale_confirm', 'sale_send', 'sale_invoice', 'sale_cancel', 'sale_edit_confirmed', 'sale_draft',
         'sale_price', 'sale_discount', 'sale_tax', 'sale_pl_show', 'sale_pl_change']

if os.path.exists(D):
    shutil.rmtree(D)
os.makedirs(D)
w(D + '/security/groups.xml', groups_xml(MOD, 'Sales', SPECS))
w(D + '/data/catalog.xml', catalog_xml(MOD, SPECS))
w(D + '/data/flags.xml', flags_xml(MOD, 'sale.model_sale_order', FLAGS))
w(D + '/views/users_page.xml', page_xml(MOD, SEC, 'Sales'))
w(D + '/i18n/ar.po', po_file(MOD, 'Sales', 'المبيعات'))

# ---------------------------------------------------------------- restrictions (server side, every way in)
own = "['|', ('user_id', '=', user.id), ('create_uid', '=', user.id)]"
own_line = "['|', ('order_id.user_id', '=', user.id), ('order_id.create_uid', '=', user.id)]"
R = [HEAD, '    <!-- Restrictions (ir.access without group = AND-ed for every user; portal users are not concerned):\n'
     '         101 no access to the section at all, 109 only his own documents (salesperson or creator) -->\n']
R.append(restrict('restrict_sale_order_access', 'Permissions 101: sales section', 'sale.model_sale_order', 'crud',
                  "[(1, '=', 1)] if (%s) else [('id', '=', 0)]" % gate(MOD, 'sale_access')))
R.append(restrict('restrict_sale_line_access', 'Permissions 101: sales section (lines)', 'sale.model_sale_order_line', 'crud',
                  "[(1, '=', 1)] if (%s) else [('id', '=', 0)]" % gate(MOD, 'sale_access')))
R.append(restrict('restrict_sale_order_own', 'Permissions 109: own sales documents', 'sale.model_sale_order', 'crud',
                  "[(1, '=', 1)] if (%s) else %s" % (gate(MOD, 'sale_all_docs'), own)))
R.append(restrict('restrict_sale_line_own', 'Permissions 109: own sales documents (lines)', 'sale.model_sale_order_line', 'crud',
                  "[(1, '=', 1)] if (%s) else %s" % (gate(MOD, 'sale_all_docs'), own_line)))
R.append(FOOT)
w(D + '/security/restrictions.xml', ''.join(R))

# ---------------------------------------------------------------- server rules
F = lambda f: 'sale.field_sale_order__' + f
DOC_FIELDS = [F(f) for f in ('partner_id', 'order_line', 'validity_date', 'payment_term_id', 'note', 'client_order_ref', 'date_order')]
RU = [HEAD, '    <!-- Server-side checks: the operation is refused with the permission number (UserError) -->\n']
RU.append(rule(MOD, 'so_create', 'create quotations', 'sale.model_sale_order', 'on_create', '''
if not ok('sale_create'):
    deny('sale_create')
for rec in records:
    pl = rec.partner_id.property_product_pricelist
    if rec.pricelist_id and pl and rec.pricelist_id != pl and not ok('sale_pl_change'):
        deny('sale_pl_change')
'''))
RU.append(rule(MOD, 'so_edit', 'edit quotations', 'sale.model_sale_order', 'on_write', '''
if not ok('sale_edit'):
    deny('sale_edit')
''', DOC_FIELDS, "[('state', 'in', ['draft', 'sent'])]", "[('state', 'in', ['draft', 'sent'])]"))
RU.append(rule(MOD, 'so_edit_confirmed', 'edit confirmed orders', 'sale.model_sale_order', 'on_write', '''
if not ok('sale_edit_confirmed'):
    deny('sale_edit_confirmed')
''', DOC_FIELDS, "[('state', '=', 'sale')]", "[('state', '=', 'sale')]"))
RU.append(rule(MOD, 'so_confirm', 'confirm quotations', 'sale.model_sale_order', 'on_write', '''
if not ok('sale_confirm'):
    deny('sale_confirm')
''', [F('state')], "[('state', 'in', ['draft', 'sent'])]", "[('state', '=', 'sale')]"))
RU.append(rule(MOD, 'so_cancel', 'cancel orders', 'sale.model_sale_order', 'on_write', '''
if not ok('sale_cancel'):
    deny('sale_cancel')
''', [F('state')], "[('state', '!=', 'cancel')]", "[('state', '=', 'cancel')]"))
RU.append(rule(MOD, 'so_draft', 'set cancelled orders back to quotation', 'sale.model_sale_order', 'on_write', '''
if not ok('sale_draft'):
    deny('sale_draft')
''', [F('state')], "[('state', '=', 'cancel')]", "[('state', '=', 'draft')]"))
RU.append(rule(MOD, 'so_pricelist', 'change the pricelist', 'sale.model_sale_order', 'on_write', '''
for rec in records:
    pl = rec.partner_id.property_product_pricelist
    if rec.pricelist_id and pl and rec.pricelist_id != pl and not ok('sale_pl_change'):
        deny('sale_pl_change')
''', [F('pricelist_id')]))
RU.append(rule(MOD, 'so_unlink', 'delete quotations', 'sale.model_sale_order', 'on_unlink', '''
if not ok('sale_delete'):
    deny('sale_delete')
'''))
# lines: price fixed on the product price, discount, taxes = the product taxes (fiscal position applied)
RU.append(rule(MOD, 'sol_values', 'price / discount / taxes of the lines', 'sale.model_sale_order_line', 'on_create_or_write', '''
# what Odoo itself gives the line (pricelist price, pricelist discount, product taxes with the fiscal position):
# a temporary line (new(), not saved) with the same order, product, quantity and unit
old_values = env.context.get('old_values') or {}
check_price, check_disc, check_tax = not ok('sale_price'), not ok('sale_discount'), not ok('sale_tax')
if check_price or check_disc or check_tax:
    for line in records:
        if line.display_type or not line.product_id or line.is_downpayment:
            continue
        ref = env['sale.order.line'].new({
            'order_id': line.order_id.id, 'product_id': line.product_id.id,
            'product_uom_qty': line.product_uom_qty, 'product_uom_id': line.product_uom_id.id,
        })
        cur = line.currency_id or line.order_id.currency_id
        name = ' (%s)' % line.product_id.display_name
        if check_price and cur.compare_amounts(line.price_unit, ref.price_unit) != 0:
            deny('sale_price', name)
        if check_disc and abs((line.discount or 0.0) - (ref.discount or 0.0)) > 0.001:
            deny('sale_discount', name)
        if check_tax and set(line.tax_ids.ids) != set(ref.tax_ids.ids):
            deny('sale_tax', name)
''', ['sale.field_sale_order_line__price_unit', 'sale.field_sale_order_line__discount', 'sale.field_sale_order_line__tax_ids', 'sale.field_sale_order_line__product_id', 'sale.field_sale_order_line__product_uom_qty']))
RU.append(rule(MOD, 'so_invoice', 'create the invoice from the order', 'sale.model_sale_advance_payment_inv', 'on_create', '''
if not ok('sale_invoice'):
    deny('sale_invoice')
'''))
# pricelists: create (117) / edit (118) / delete (119). A pricelist and its rules written in the same transaction
# as its creation (create_date == write time of this transaction) belong to "create".
RU.append(rule(MOD, 'pl_create', 'create pricelists', 'product.model_product_pricelist', 'on_create', '''
if not ok('sale_pl_create'):
    deny('sale_pl_create')
'''))
RU.append(rule(MOD, 'pl_edit', 'edit pricelists', 'product.model_product_pricelist', 'on_write', '''
if not ok('sale_pl_edit'):
    for rec in records:
        if rec.create_date != rec.write_date:
            deny('sale_pl_edit', ' (%s)' % rec.display_name)
'''))
RU.append(rule(MOD, 'pl_item_edit', 'edit pricelist rules', 'product.model_product_pricelist_item', 'on_create_or_write', '''
if not ok('sale_pl_edit'):
    for rec in records:
        # rules of a pricelist created now (same transaction) = part of "create"
        if rec.pricelist_id.create_date != rec.write_date or not ok('sale_pl_create'):
            deny('sale_pl_edit', ' (%s)' % rec.pricelist_id.display_name)
'''))
RU.append(rule(MOD, 'pl_unlink', 'delete pricelists', 'product.model_product_pricelist', 'on_unlink', '''
if not ok('sale_pl_delete'):
    deny('sale_pl_delete')
'''))
RU.append(rule(MOD, 'pl_item_unlink', 'delete pricelist rules', 'product.model_product_pricelist_item', 'on_unlink', '''
if not ok('sale_pl_edit'):
    deny('sale_pl_edit')
'''))
RU.append(FOOT)
w(D + '/data/rules.xml', ''.join(RU))

# ---------------------------------------------------------------- views: hide / lock what the user may not use
def hide(xp, flag):
    return '''            <xpath expr="%s" position="attributes">
                <attribute name="invisible" add="not x_odo20_can_%s" separator=" or "/>
            </xpath>
''' % (escape(xp), flag)


def lock(xp, cond):
    return '''            <xpath expr="%s" position="attributes">
                <attribute name="readonly" add="%s" separator=" or "/>
            </xpath>
''' % (escape(xp), escape(cond))


V = [HEAD, '''    <!-- Sales: hide / lock what the current user may not use (the server rules refuse it in any other way) -->
    <record id="view_order_form_%s" model="ir.ui.view">
        <field name="name">sale.order.form.%s</field>
        <field name="model">sale.order</field>
        <field name="inherit_id" ref="sale.view_order_form"/>
        <field name="arch" type="xml">
            <xpath expr="//header" position="inside">
%s            </xpath>
''' % (MOD, MOD, ''.join('                <field name="x_odo20_can_%s" invisible="1"/>\n' % f for f in FLAGS))]
V.append(hide("//header/button[@name='action_confirm'][1]", 'sale_confirm'))
V.append(hide("//header/button[@name='action_confirm'][2]", 'sale_confirm'))
V.append(hide("//header/button[@name='action_cancel']", 'sale_cancel'))
V.append(hide("//header/button[@name='action_draft']", 'sale_draft'))
for bid in ('quotation_send_primary', 'send_proforma_primary', 'send_proforma', 'quotation_send'):
    V.append(hide("//header/button[@id='%s']" % bid, 'sale_send'))
V.append(hide("//header/button[@id='create_invoice']", 'sale_invoice'))
V.append(hide("//header/button[@id='create_invoice_percentage']", 'sale_invoice'))
# whole document: not editable without "edit" (quotation) / "edit after confirmation" (order)
for xp in ("//field[@name='partner_id']", "//field[@name='order_line']", "//field[@name='validity_date']",
           "//group[@name='order_details']//field[@name='payment_term_id']", "//field[@name='note']"):
    V.append(lock(xp, "(state in ('draft', 'sent') and id and not x_odo20_can_sale_edit) or (state == 'sale' and not x_odo20_can_sale_edit_confirmed)"))
V.append(lock("//field[@name='order_line']/list//field[@name='price_unit']", 'not parent.x_odo20_can_sale_price'))
V.append(lock("//field[@name='order_line']/list//field[@name='discount']", 'not parent.x_odo20_can_sale_discount'))
V.append(lock("//field[@name='order_line']/list//field[@name='tax_ids']", 'not parent.x_odo20_can_sale_tax'))
V.append('''            <xpath expr="//button[@name='action_open_discount_wizard'][1]" position="attributes">
                <attribute name="invisible" add="not x_odo20_can_sale_discount" separator=" or "/>
            </xpath>
''')
V.append(hide("//label[@for='pricelist_id']", 'sale_pl_show'))
V.append(hide("//div[field[@name='pricelist_id']]", 'sale_pl_show'))
V.append(lock("//div/field[@name='pricelist_id']", 'not x_odo20_can_sale_pl_change'))
V.append('''        </field>
    </record>
    <!-- "Create Invoices" in the list of orders -->
    <record id="view_order_list_%s" model="ir.ui.view">
        <field name="name">sale.order.list.%s</field>
        <field name="model">sale.order</field>
        <field name="inherit_id" ref="sale.view_order_tree"/>
        <field name="arch" type="xml">
            <xpath expr="//header/button[@name='%%(sale.action_view_sale_advance_payment_inv)d']" position="attributes">
                <attribute name="groups">%s.g_sale_invoice</attribute>
            </xpath>
        </field>
    </record>
''' % (MOD, MOD, MOD))
V.append(FOOT)
w(D + '/views/sale_views.xml', ''.join(V))

w(D + '/__manifest__.py', '''# -*- coding: utf-8 -*-
{
    'name': 'Permissions: Sales',
    'summary': 'Permissions tab "Sales": access, create, edit, confirm, cancel, delete, own documents, price, discount, taxes, pricelists',
    'description': 'Numbered permissions 101-118 of the Sales section, enforced on the server (rules and restrictions).',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Hidden',
    'version': '20.0.1.0.0',
    'depends': ['20_001_base', '20_002_permissions', 'sale_management'],
    'data': [
        'security/groups.xml',
        'data/catalog.xml',
        'data/flags.xml',
        'security/restrictions.xml',
        'views/users_page.xml',
        'views/sale_views.xml',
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
