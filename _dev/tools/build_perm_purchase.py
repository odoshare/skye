"""Generates skye20/mods/20_251_purchase_permissions (permissions tab "Purchases")."""
import os, sys, shutil
sys.path.insert(0, os.path.dirname(__file__))
from permgen import *

MOD = '20_251_purchase_permissions'
D = '/home/claude/skye20/mods/' + MOD
SEC = 'purchase'
PO = 'purchase.order'
SPECS = [
    # (number, code, section, level, Arabic, English, usual Odoo right that ticks it by default)
    (201, 'pur_access', SEC, 'general', 'الدخول لقسم المشتريات (طلبات عروض الأسعار وأوامر الشراء)', 'Access the Purchases section (RFQs and purchase orders)', PO + ':read'),
    (202, 'pur_create', SEC, 'general', 'إنشاء طلبات عروض الأسعار', 'Create RFQs', PO + ':create'),
    (203, 'pur_edit', SEC, 'general', 'تعديل طلبات عروض الأسعار', 'Edit RFQs', PO + ':write'),
    (204, 'pur_confirm', SEC, 'general', 'اعتماد طلب عرض السعر (تحويله إلى أمر شراء)', 'Confirm an RFQ (turn it into a purchase order)', PO + ':write'),
    (205, 'pur_send', SEC, 'general', 'إرسال طلب عرض السعر وأمر الشراء بالبريد الإلكتروني', 'Send the RFQ / purchase order by e-mail', PO + ':read'),
    (206, 'pur_bill', SEC, 'general', 'إنشاء فاتورة المورد من أمر الشراء', 'Create the vendor bill from the purchase order', 'account.move:create'),
    (207, 'pur_approve', SEC, 'custom', 'الموافقة على أوامر الشراء التي تحتاج موافقة', 'Approve purchase orders waiting for approval', 'group:purchase.group_purchase_manager'),
    (208, 'pur_cancel', SEC, 'custom', 'إلغاء طلبات عروض الأسعار وأوامر الشراء', 'Cancel RFQs and purchase orders', PO + ':write'),
    (209, 'pur_delete', SEC, 'custom', 'حذف طلبات عروض الأسعار', 'Delete RFQs', PO + ':unlink'),
    (210, 'pur_all_docs', SEC, 'custom', 'مشاهدة مستندات المستخدمين الآخرين (بدونها: مستنداته فقط)', 'See the documents of other users (without it: only his own)', PO + ':read'),
    (211, 'pur_edit_confirmed', SEC, 'custom', 'تعديل أمر الشراء بعد اعتماده', 'Edit a purchase order after confirmation', PO + ':write'),
    (212, 'pur_draft', SEC, 'custom', 'إعادة الأمر الملغى إلى طلب عرض سعر', 'Set a cancelled order back to RFQ', PO + ':write'),
    (213, 'pur_unlock', SEC, 'custom', 'فتح قفل أمر الشراء المقفول', 'Unlock a locked purchase order', 'group:purchase.group_purchase_manager'),
    (214, 'pur_price', SEC, 'custom', 'تغيير سعر الشراء في البنود (بدونها: السعر ثابت على سعر المورد أو التكلفة)', 'Change the purchase price on the lines (without it: the vendor price / cost is fixed)', PO + ':write'),
    (215, 'pur_discount', SEC, 'custom', 'إعطاء خصم في البنود', 'Give a discount on the lines', PO + ':write'),
    (216, 'pur_tax', SEC, 'custom', 'تغيير الضرائب في البنود (إضافة أو حذف أو استبدال)', 'Change the taxes on the lines (add, remove or replace)', PO + ':write'),
    (217, 'pur_seller_create', SEC, 'custom', 'إضافة سعر مورد جديد للمنتج', 'Add a new vendor price to a product', 'product.supplierinfo:create'),
    (218, 'pur_seller_edit', SEC, 'custom', 'تعديل أسعار الموردين الموجودة', 'Edit existing vendor prices', 'product.supplierinfo:write'),
    (219, 'pur_seller_delete', SEC, 'custom', 'حذف أسعار الموردين', 'Delete vendor prices', 'product.supplierinfo:unlink'),
]
FLAGS = ['pur_edit', 'pur_confirm', 'pur_send', 'pur_bill', 'pur_approve', 'pur_cancel', 'pur_edit_confirmed', 'pur_draft',
         'pur_unlock', 'pur_price', 'pur_discount', 'pur_tax']

if os.path.exists(D):
    shutil.rmtree(D)
os.makedirs(D)
w(D + '/security/groups.xml', groups_xml(MOD, 'Purchases', SPECS))
w(D + '/data/catalog.xml', catalog_xml(MOD, SPECS))
w(D + '/data/flags.xml', flags_xml(MOD, 'purchase.model_purchase_order', FLAGS))
w(D + '/views/users_page.xml', page_xml(MOD, SEC, 'Purchases'))
w(D + '/i18n/ar.po', po_file(MOD, 'Purchases', 'المشتريات'))

# ---------------------------------------------------------------- restrictions
own = "['|', ('user_id', '=', user.id), ('create_uid', '=', user.id)]"
own_line = "['|', ('order_id.user_id', '=', user.id), ('order_id.create_uid', '=', user.id)]"
R = [HEAD, '    <!-- Restrictions (AND-ed for every user, portal users not concerned): 201 no access to the section,\n'
     '         210 only his own documents (buyer or creator) -->\n']
for m, ref in (('order', 'purchase.model_purchase_order'), ('line', 'purchase.model_purchase_order_line')):
    R.append(restrict('restrict_pur_%s_access' % m, 'Permissions 201: purchases section (%s)' % m, ref, 'crud',
                      "[(1, '=', 1)] if (%s) else [('id', '=', 0)]" % gate(MOD, 'pur_access')))
    R.append(restrict('restrict_pur_%s_own' % m, 'Permissions 210: own purchase documents (%s)' % m, ref, 'crud',
                      "[(1, '=', 1)] if (%s) else %s" % (gate(MOD, 'pur_all_docs'), own if m == 'order' else own_line)))
R.append(FOOT)
w(D + '/security/restrictions.xml', ''.join(R))

# ---------------------------------------------------------------- server rules
F = lambda f: 'purchase.field_purchase_order__' + f
DOC_FIELDS = [F(f) for f in ('partner_id', 'order_line', 'date_planned', 'payment_term_id', 'partner_ref', 'note', 'date_order', 'currency_id')]
RU = [HEAD, '    <!-- Server-side checks: the operation is refused with the permission number (UserError) -->\n']
RU.append(rule(MOD, 'po_create', 'create RFQs', 'purchase.model_purchase_order', 'on_create', '''
if not ok('pur_create'):
    deny('pur_create')
'''))
RU.append(rule(MOD, 'po_edit', 'edit RFQs', 'purchase.model_purchase_order', 'on_write', '''
if not ok('pur_edit'):
    deny('pur_edit')
''', DOC_FIELDS, "[('state', 'in', ['draft', 'sent'])]", "[('state', 'in', ['draft', 'sent'])]"))
RU.append(rule(MOD, 'po_edit_confirmed', 'edit confirmed orders', 'purchase.model_purchase_order', 'on_write', '''
if not ok('pur_edit_confirmed'):
    deny('pur_edit_confirmed')
''', DOC_FIELDS, "[('state', 'in', ['to approve', 'purchase'])]", "[('state', 'in', ['to approve', 'purchase'])]"))
RU.append(rule(MOD, 'po_confirm', 'confirm RFQs', 'purchase.model_purchase_order', 'on_write', '''
if not ok('pur_confirm'):
    deny('pur_confirm')
''', [F('state')], "[('state', 'in', ['draft', 'sent'])]", "[('state', 'in', ['to approve', 'purchase'])]"))
RU.append(rule(MOD, 'po_approve', 'approve orders', 'purchase.model_purchase_order', 'on_write', '''
if not ok('pur_approve'):
    deny('pur_approve')
''', [F('state')], "[('state', '=', 'to approve')]", "[('state', '=', 'purchase')]"))
RU.append(rule(MOD, 'po_cancel', 'cancel orders', 'purchase.model_purchase_order', 'on_write', '''
if not ok('pur_cancel'):
    deny('pur_cancel')
''', [F('state')], "[('state', '!=', 'cancel')]", "[('state', '=', 'cancel')]"))
RU.append(rule(MOD, 'po_draft', 'set cancelled orders back to RFQ', 'purchase.model_purchase_order', 'on_write', '''
if not ok('pur_draft'):
    deny('pur_draft')
''', [F('state')], "[('state', '=', 'cancel')]", "[('state', '=', 'draft')]"))
RU.append(rule(MOD, 'po_unlock', 'unlock orders', 'purchase.model_purchase_order', 'on_write', '''
if not ok('pur_unlock'):
    deny('pur_unlock')
''', [F('locked')], "[('locked', '=', True)]", "[('locked', '=', False)]"))
RU.append(rule(MOD, 'po_unlink', 'delete RFQs', 'purchase.model_purchase_order', 'on_unlink', '''
if not ok('pur_delete'):
    deny('pur_delete')
'''))
RU.append(rule(MOD, 'pol_values', 'price / discount / taxes of the lines', 'purchase.model_purchase_order_line', 'on_create_or_write', '''
# what Odoo itself gives the line (vendor price or cost, vendor discount, product taxes with the fiscal position):
# a temporary line (new(), not saved) with the same order, product, quantity and unit
check_price, check_disc, check_tax = not ok('pur_price'), not ok('pur_discount'), not ok('pur_tax')
if check_price or check_disc or check_tax:
    for line in records:
        if line.display_type or not line.product_id or line.is_downpayment:
            continue
        ref = env['purchase.order.line'].new({
            'order_id': line.order_id.id, 'product_id': line.product_id.id,
            'product_qty': line.product_qty, 'uom_id': line.uom_id.id, 'company_id': line.order_id.company_id.id,
        })
        cur = line.currency_id or line.order_id.currency_id
        name = ' (%s)' % line.product_id.display_name
        if check_price and cur.compare_amounts(line.price_unit, ref.price_unit) != 0:
            deny('pur_price', name)
        if check_disc and abs((line.discount or 0.0) - (ref.discount or 0.0)) > 0.001:
            deny('pur_discount', name)
        if check_tax:
            # Odoo 20 sets the purchase taxes by onchange (not computed): product purchase taxes of the company
            # (or a parent company), mapped by the fiscal position of the order
            company = line.order_id.company_id
            taxes = line.product_id.sudo().supplier_taxes_id.filtered(lambda t: t.company_id.id in company.parent_ids.ids)
            fpos = line.order_id.fiscal_position_id
            expected = fpos.map_tax(taxes) if fpos else taxes
            if set(line.tax_ids.ids) != set(expected.ids):
                deny('pur_tax', name)
''', ['purchase.field_purchase_order_line__price_unit', 'purchase.field_purchase_order_line__discount',
      'purchase.field_purchase_order_line__tax_ids', 'purchase.field_purchase_order_line__product_id',
      'purchase.field_purchase_order_line__product_qty']))
# vendor bill made from a purchase order (its lines are linked to the order lines)
RU.append(rule(MOD, 'po_bill', 'create the vendor bill from the order', 'account.model_account_move', 'on_create', '''
if not ok('pur_bill'):
    for move in records:
        if move.move_type in ('in_invoice', 'in_refund') and move.invoice_line_ids.filtered('purchase_line_id'):
            deny('pur_bill')
'''))
# vendor prices (product.supplierinfo): create / edit / delete
RU.append(rule(MOD, 'seller_create', 'add vendor prices', 'product.model_product_supplierinfo', 'on_create', '''
if not ok('pur_seller_create'):
    deny('pur_seller_create')
'''))
RU.append(rule(MOD, 'seller_edit', 'edit vendor prices', 'product.model_product_supplierinfo', 'on_write', '''
if not ok('pur_seller_edit'):
    for rec in records:
        # written in the same transaction as its creation = part of "add"
        if rec.create_date != rec.write_date or not ok('pur_seller_create'):
            deny('pur_seller_edit', ' (%s)' % rec.partner_id.display_name)
'''))
RU.append(rule(MOD, 'seller_unlink', 'delete vendor prices', 'product.model_product_supplierinfo', 'on_unlink', '''
if not ok('pur_seller_delete'):
    deny('pur_seller_delete')
'''))
RU.append(FOOT)
w(D + '/data/rules.xml', ''.join(RU))


# ---------------------------------------------------------------- views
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


V = [HEAD, '''    <!-- Purchases: hide / lock what the current user may not use (the server rules refuse it in any other way) -->
    <record id="view_purchase_form_%s" model="ir.ui.view">
        <field name="name">purchase.order.form.%s</field>
        <field name="model">purchase.order</field>
        <field name="inherit_id" ref="purchase.purchase_order_form"/>
        <field name="arch" type="xml">
            <xpath expr="//header" position="inside">
%s            </xpath>
''' % (MOD, MOD, ''.join('                <field name="x_odo20_can_%s" invisible="1"/>\n' % f for f in FLAGS))]
for i in (1, 2, 3):
    V.append(hide("//header/button[@name='action_rfq_send'][%d]" % i, 'pur_send'))
V.append(hide("//header/button[@id='bid_confirm']", 'pur_confirm'))
V.append(hide("//header/button[@id='draft_confirm']", 'pur_confirm'))
V.append(hide("//header/button[@name='button_approve']", 'pur_approve'))
V.append(hide("//header/button[@name='button_cancel']", 'pur_cancel'))
V.append(hide("//header/button[@name='button_draft']", 'pur_draft'))
V.append(hide("//header/button[@name='button_unlock']", 'pur_unlock'))
for xp in ("//group//field[@name='partner_id']", "//field[@name='order_line']", "//field[@name='partner_ref']",
           "//field[@name='payment_term_id']"):
    V.append(lock(xp, "(state in ('draft', 'sent') and id and not x_odo20_can_pur_edit) or (state in ('to approve', 'purchase') and not x_odo20_can_pur_edit_confirmed)"))
V.append(lock("//field[@name='order_line']/list/field[@name='price_unit']", 'not parent.x_odo20_can_pur_price'))
V.append(lock("//field[@name='order_line']/list/field[@name='discount']", 'not parent.x_odo20_can_pur_discount'))
V.append(lock("//field[@name='order_line']/list/field[@name='tax_ids']", 'not parent.x_odo20_can_pur_tax'))
V.append('''        </field>
    </record>
    <!-- "Create Bills" in the list of orders -->
    <record id="view_purchase_list_%s" model="ir.ui.view">
        <field name="name">purchase.order.list.%s</field>
        <field name="model">purchase.order</field>
        <field name="inherit_id" ref="purchase.purchase_order_view_tree"/>
        <field name="arch" type="xml">
            <xpath expr="//button[@name='action_create_invoice']" position="attributes">
                <attribute name="groups">%s.g_pur_bill</attribute>
            </xpath>
        </field>
    </record>
''' % (MOD, MOD, MOD))
V.append(FOOT)
w(D + '/views/purchase_views.xml', ''.join(V))

w(D + '/__manifest__.py', '''# -*- coding: utf-8 -*-
{
    'name': 'Permissions: Purchases',
    'summary': 'Permissions tab "Purchases": access, create, edit, confirm, approve, cancel, delete, own documents, price, discount, taxes, vendor prices',
    'description': 'Numbered permissions 201-219 of the Purchases section, enforced on the server (rules and restrictions).',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Hidden',
    'version': '20.0.1.0.0',
    'depends': ['20_001_base', '20_002_permissions', 'purchase'],
    'data': [
        'security/groups.xml',
        'data/catalog.xml',
        'data/flags.xml',
        'security/restrictions.xml',
        'views/users_page.xml',
        'views/purchase_views.xml',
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
