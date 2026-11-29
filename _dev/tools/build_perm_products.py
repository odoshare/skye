"""Generates skye20/mods/20_426_products_permissions (permissions tab "Products", 501-514)."""
import os, sys, shutil
sys.path.insert(0, os.path.dirname(__file__))
from permgen import *

MOD = '20_426_products_permissions'
D = '/home/claude/skye20/mods/' + MOD
SEC = 'product'
PT, PC = 'product.template', 'product.category'
SPECS = [
    (501, 'prod_access', SEC, 'general', 'الدخول لشاشة المنتجات (القوائم)', 'Open the products screens (menus)', PT + ':read'),
    (502, 'prod_create', SEC, 'general', 'إنشاء منتجات جديدة', 'Create new products', PT + ':create'),
    (503, 'prod_edit', SEC, 'general', 'تعديل بيانات المنتجات (الاسم والنوع والفئة والوحدة والوصف)', 'Edit product data (name, type, category, unit, description)', PT + ':write'),
    (504, 'prod_sale_price', SEC, 'general', 'تعديل سعر البيع', 'Edit the sales price', PT + ':write'),
    (505, 'prod_cost_view', SEC, 'custom', 'مشاهدة التكلفة', 'See the cost', PT + ':read'),
    (506, 'prod_cost', SEC, 'custom', 'تعديل التكلفة (في الشاشة)', 'Edit the cost (on the screen)', PT + ':write'),
    (507, 'prod_tax', SEC, 'custom', 'تعديل ضرائب البيع والشراء للمنتج', 'Edit the sales and purchase taxes of the product', PT + ':write'),
    (508, 'prod_code', SEC, 'custom', 'تعديل الكود الداخلي والباركود', 'Edit the internal reference and the barcode', PT + ':write'),
    (509, 'prod_archive', SEC, 'custom', 'أرشفة المنتجات وإلغاء أرشفتها', 'Archive and unarchive products', PT + ':write'),
    (510, 'prod_delete', SEC, 'custom', 'حذف المنتجات', 'Delete products', PT + ':unlink'),
    (511, 'prod_categ_create', SEC, 'custom', 'إنشاء فئة منتجات جديدة', 'Create a new product category', PC + ':create'),
    (512, 'prod_categ_edit', SEC, 'custom', 'تعديل فئات المنتجات الموجودة', 'Edit existing product categories', PC + ':write'),
    (513, 'prod_categ_delete', SEC, 'custom', 'حذف فئات المنتجات', 'Delete product categories', PC + ':unlink'),
]
FLAGS = ['prod_edit', 'prod_sale_price', 'prod_cost_view', 'prod_cost', 'prod_tax', 'prod_code', 'prod_archive']
MENUS = ['sale.menu_product_template_action', 'account.product_product_menu_sellable', 'account.product_product_menu_purchasable',
         'stock.menu_product_variant_config_stock', 'purchase.menu_procurement_partner_contact_form', 'stock.menu_product_stock',
         'account.menu_product_product_categories', 'stock.menu_product_category_config_stock', 'purchase.menu_product_category_config_purchase']

if os.path.exists(D):
    shutil.rmtree(D)
os.makedirs(D)
w(D + '/security/groups.xml', groups_xml(MOD, 'Products', SPECS))
w(D + '/data/catalog.xml', catalog_xml(MOD, SPECS))
w(D + '/data/flags.xml', flags_xml(MOD, 'product.model_product_template', FLAGS))
w(D + '/views/users_page.xml', page_xml(MOD, SEC, 'Products'))
w(D + '/i18n/ar.po', po_file(MOD, 'Products', 'المنتجات'))

# ---------------------------------------------------------------- menus: shown only with 501 (the products stay readable
# everywhere else: on orders, invoices, the point of sale ...). The parent menus keep the rights of their app.
w(D + '/data/menus.xml', HEAD + '''    <!-- 501: the product menus of the installed apps get the hidden group g_prod_access (not enabled users and
         administrators have it). The products stay readable in the documents; only the screens are hidden. -->
    <record id="action_menus" model="ir.actions.server">
        <field name="name">Permissions: product menus</field>
        <field name="model_id" ref="base.model_ir_ui_menu"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[
g = env.ref('%s.g_prod_access')
for xid in %r:
    m = env.ref(xid, raise_if_not_found=False)
    if m and g not in m.group_ids:
        m.sudo().write({'group_ids': [(4, g.id)]})
]]></field>
    </record>
    <function model="ir.actions.server" name="run" eval="[ref('action_menus')]"/>
''' % (MOD, MENUS) + FOOT)

# ---------------------------------------------------------------- server rules
F = lambda f: 'product.field_product_template__' + f
RU = [HEAD, '''    <!-- Server-side checks (the cost is locked on the screen only: Odoo changes it by itself, e.g. average cost
         on receipts, and the rules cannot tell that change from the user's) -->
''']
RU.append(rule(MOD, 'pt_create', 'create products', 'product.model_product_template', 'on_create', '''
if not ok('prod_create'):
    deny('prod_create')
'''))
RU.append(rule(MOD, 'pt_edit', 'edit product data', 'product.model_product_template', 'on_write', '''
if not ok('prod_edit'):
    for rec in records:
        if rec.create_date != rec.write_date or not ok('prod_create'):
            deny('prod_edit', ' (%s)' % rec.display_name)
''', [F(f) for f in ('name', 'type', 'categ_id', 'uom_id', 'description_sale', 'description_purchase', 'sale_ok', 'purchase_ok')]))
RU.append(rule(MOD, 'pt_price', 'edit the sales price', 'product.model_product_template', 'on_write', '''
if not ok('prod_sale_price'):
    for rec in records:
        if rec.create_date != rec.write_date or not ok('prod_create'):
            deny('prod_sale_price', ' (%s)' % rec.display_name)
''', [F('list_price')]))
RU.append(rule(MOD, 'pt_tax', 'edit the product taxes', 'product.model_product_template', 'on_write', '''
if not ok('prod_tax'):
    for rec in records:
        if rec.create_date != rec.write_date or not ok('prod_create'):
            deny('prod_tax', ' (%s)' % rec.display_name)
''', ['account.field_product_template__taxes_id', 'account.field_product_template__supplier_taxes_id']))
RU.append(rule(MOD, 'pt_code', 'edit reference / barcode', 'product.model_product_template', 'on_write', '''
if not ok('prod_code'):
    for rec in records:
        if rec.create_date != rec.write_date or not ok('prod_create'):
            deny('prod_code', ' (%s)' % rec.display_name)
''', [F('default_code'), F('barcode')]))
RU.append(rule(MOD, 'pt_archive', 'archive products', 'product.model_product_template', 'on_write', '''
if not ok('prod_archive'):
    deny('prod_archive')
''', [F('active')]))
RU.append(rule(MOD, 'pt_unlink', 'delete products', 'product.model_product_template', 'on_unlink', '''
if not ok('prod_delete'):
    deny('prod_delete')
'''))
RU.append(rule(MOD, 'pp_unlink', 'delete product variants', 'product.model_product_product', 'on_unlink', '''
if not ok('prod_delete'):
    deny('prod_delete')
'''))
RU.append(rule(MOD, 'pc_create', 'create categories', 'product.model_product_category', 'on_create', '''
if not ok('prod_categ_create'):
    deny('prod_categ_create')
'''))
RU.append(rule(MOD, 'pc_edit', 'edit categories', 'product.model_product_category', 'on_write', '''
if not ok('prod_categ_edit'):
    for rec in records:
        if rec.create_date != rec.write_date or not ok('prod_categ_create'):
            deny('prod_categ_edit', ' (%s)' % rec.display_name)
'''))
RU.append(rule(MOD, 'pc_unlink', 'delete categories', 'product.model_product_category', 'on_unlink', '''
if not ok('prod_categ_delete'):
    deny('prod_categ_delete')
'''))
RU.append(FOOT)
w(D + '/data/rules.xml', ''.join(RU))


def att(xp, name, cond):
    return '''            <xpath expr="%s" position="attributes">
                <attribute name="%s" add="%s" separator=" or "/>
            </xpath>
''' % (escape(xp), name, escape(cond))


V = [HEAD, '''    <!-- Product form: lock / hide what the current user may not use. A product being created (no id yet) is
         editable when the user may create products. -->
    <record id="view_product_form_%s" model="ir.ui.view">
        <field name="name">product.template.form.%s</field>
        <field name="model">product.template</field>
        <field name="inherit_id" ref="product.product_template_only_form_view"/>
        <field name="arch" type="xml">
            <xpath expr="//sheet" position="inside">
%s            </xpath>
''' % (MOD, MOD, ''.join('                <field name="x_odo20_can_%s" invisible="1"/>\n' % f for f in FLAGS))]
LOCK = lambda flag: "id and not x_odo20_can_%s" % flag
for f in ('name', 'type', 'categ_id', 'description_sale', 'sale_ok', 'purchase_ok'):
    V.append(att("//field[@name='%s']" % f, 'readonly', LOCK('prod_edit')))
V.append(att("//field[@name='list_price']", 'readonly', LOCK('prod_sale_price')))
V.append(att("//field[@name='standard_price']", 'readonly', LOCK('prod_cost')))
V.append(att("//field[@name='standard_price']", 'invisible', 'not x_odo20_can_prod_cost_view'))
V.append(att("//label[@for='standard_price']", 'invisible', 'not x_odo20_can_prod_cost_view'))
V.append(att("//field[@name='taxes_id']", 'readonly', LOCK('prod_tax')))
V.append(att("//field[@name='supplier_taxes_id']", 'readonly', LOCK('prod_tax')))
V.append(att("//field[@name='default_code']", 'readonly', LOCK('prod_code')))
V.append(att("//field[@name='barcode']", 'readonly', LOCK('prod_code')))
V.append('''        </field>
    </record>
    <!-- Product list: the cost column follows 505 -->
    <record id="view_product_list_%s" model="ir.ui.view">
        <field name="name">product.template.list.%s</field>
        <field name="model">product.template</field>
        <field name="inherit_id" ref="product.product_template_tree_view"/>
        <field name="arch" type="xml">
            <xpath expr="//field[@name='standard_price']" position="attributes">
                <attribute name="groups">%s.g_prod_cost_view</attribute>
            </xpath>
        </field>
    </record>
''' % (MOD, MOD, MOD))
V.append(FOOT)
w(D + '/views/product_views.xml', ''.join(V))

w(D + '/__manifest__.py', '''# -*- coding: utf-8 -*-
{
    'name': 'Permissions: Products',
    'summary': 'Permissions tab "Products": screens, create, edit, sales price, cost, taxes, reference / barcode, archive, delete, categories',
    'description': 'Numbered permissions 501-513 of the Products section, enforced on the server (rules) and on the screens.',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Hidden',
    'version': '20.0.1.0.0',
    'depends': ['20_001_base', '20_002_permissions', 'product', 'account'],
    'data': [
        'security/groups.xml',
        'data/catalog.xml',
        'data/flags.xml',
        'data/menus.xml',
        'views/users_page.xml',
        'views/product_views.xml',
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
