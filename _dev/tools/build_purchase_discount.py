"""Build 20_253_purchase_discount (purchase discounts: RFQ / purchase order and purchase invoice).
The fields / automations / views that repeat are written from templates here. README.md and i18n/ar.po are kept as
they are in the module folder (edit them there). usage: python3 build_purchase_discount.py"""
import os, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MOD = '20_253_purchase_discount'
D = os.path.join(ROOT, MOD)
VERSION = '20.0.1.0.1'
ICON = os.path.join(ROOT, '20_050_theme/static/description/icon.png')

MANIFEST = '''# -*- coding: utf-8 -*-
{
    'name': '253 · Purchase Discount',
    'summary': 'Purchase discounts: on the line and on the total (percent or amount), in the purchase orders and the purchase invoices',
    'description': """
Skye Purchase Discount
======================
RFQs / purchase orders and purchase invoices, like the sales discount (20_153_sales_discount):

* Discount on the line: percent or fixed amount (on the line total), the way chosen in the settings of the section
* Discount on the total: percent or fixed amount, in the totals table; taken off the total with VAT, without
  changing the bill (lines, VAT, total). When the purchase invoice is posted, a discount entry (vendor payable /
  discount received) is posted and reconciled with it: the company owes the vendor the net. Carried from the purchase
  order to the bill (in proportion to what is billed)
* Settings of the sections 250 and 275 (tab "Discount" of the gear page) and 4 permissions in each section

Data-only module.
""",
    'version': '%(version)s',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'purchase', 'account', 'base_automation', '20_153_sales_discount', '20_250_purchase_dashboard'],
    'data': [
        'data/settings.xml',
        'data/fields.xml',
        'data/automation.xml',
        'views/purchase_views.xml',
    ],
    'installable': True,
    'application': False,
}
'''

FIELD = '''    <record id="field_%(table)s__%(name)s" model="ir.model.fields">
        <field name="model_id" ref="%(model_ref)s"/>
        <field name="name">%(name)s</field>
        <field name="field_description">%(desc)s</field>
        <field name="ttype">%(ttype)s</field>%(extra)s
        <field name="state">manual</field>
    </record>
'''

def field(table, model_ref, name, desc, ttype, extra):
    return FIELD % dict(table=table, model_ref=model_ref, name=name, desc=desc, ttype=ttype, extra=extra)

def stored(*lines):
    return ''.join('\n        ' + x for x in lines) + '\n        <field name="store" eval="True"/>'

def computed(depends, code):
    return ('\n        <field name="depends">%s</field>\n        <field name="compute"><![CDATA[%s]]></field>'
            '\n        <field name="readonly" eval="True"/>\n        <field name="store" eval="False"/>') % (depends, code)

TOTALS = ['x_odo20_gross', 'x_odo20_untaxed_net', 'x_odo20_before_ldisc', 'x_odo20_ldisc', 'x_odo20_tdisc_amount', 'x_odo20_net']
TOTAL_DESC = {
    'x_odo20_gross': 'Total with VAT (before the total discount)', 'x_odo20_untaxed_net': 'Amount after discount',
    'x_odo20_before_ldisc': 'Amount before discount', 'x_odo20_ldisc': 'Line discounts',
    'x_odo20_tdisc_amount': 'Total discount amount', 'x_odo20_net': 'Net due',
}
PO_DEPENDS = ('order_line.price_subtotal,order_line.price_total,order_line.discount,order_line.price_unit,'
              'order_line.product_qty,order_line.display_type,x_odo20_tdisc_mode,x_odo20_tdisc_value,currency_id')

def total_code(name):
    # each field computes all the figures from the lines (a manual field cannot depend on another manual computed field
    # when the module is loaded from the server addons path)
    return '''for doc in self:
    gross = untaxed = before = 0.0
    for line in doc.order_line:
        if line.display_type:
            continue
        gross += line.price_total
        untaxed += line.price_subtotal
        if (line.discount or 0.0) < 100:
            before += line.price_subtotal / (1 - (line.discount or 0.0) / 100.0)
        else:
            before += line.product_qty * line.price_unit
    value = doc.x_odo20_tdisc_value or 0.0
    if (doc.x_odo20_tdisc_mode or 'fixed') == 'fixed':
        tdisc = value
    else:
        tdisc = gross * value / 100.0
    tdisc = doc.currency_id.round(max(0.0, min(tdisc, gross))) if doc.currency_id else max(0.0, min(tdisc, gross))
    values = {'x_odo20_gross': gross, 'x_odo20_untaxed_net': untaxed, 'x_odo20_before_ldisc': before, 'x_odo20_ldisc': before - untaxed, 'x_odo20_tdisc_amount': tdisc, 'x_odo20_net': gross - tdisc}
    doc['%s'] = values['%s']''' % (name, name)

def allowed_code(kind):
    cfgf = 'x_line_mode' if kind == 'ld' else 'x_total_mode'
    tag = 'line' if kind == 'ld' else 'total'
    return '''# Skye: way of the discount on the %(tag)s shown to this user (settings of the section 250 + permission)
user = self.env.user
enabled = ('x_odo20_perm_enabled' in user) and user.x_odo20_perm_enabled
cfg = self.env.ref('20_253_purchase_discount.disc_cfg_250', raise_if_not_found=False)
for doc in self:
    mode = (cfg.%(cfgf)s if cfg else False) or 'fixed'
    if enabled:
        group = self.env.ref('20_251_purchase_permissions.g_pur_disc_%(tag)s_%%s' %% ('pct' if mode == 'percent' else 'amt'), raise_if_not_found=False)
        if group and group not in user.all_group_ids:
            mode = ''
    doc['x_odo20_%(kind)s_allowed'] = mode''' % dict(tag=tag, cfgf=cfgf, kind=kind)

def fields_xml():
    sel = '<field name="selection">[(\'percent\', \'%\'), (\'fixed\', \'مبلغ\')]</field>'
    out = ['''<?xml version="1.0" encoding="utf-8"?>
<odoo>
    <!-- Generated by _dev/tools/build_purchase_discount.py. Amount fields are "float" (shown with the monetary widget):
         a manual "monetary" field whose currency is an Odoo field is skipped while loading from the server addons path.
         The fields of the purchase invoices (account.move / account.move.line) are those of 20_153_sales_discount. -->
    <!-- purchase_order_line: discount of the line: value entered (percent or fixed amount on the line total), applied
         to Odoo discount (%) -->
''']
    L, Lr = 'purchase_order_line', 'purchase.model_purchase_order_line'
    out.append(field(L, Lr, 'x_odo20_disc_mode', 'Discount Type', 'selection', stored(sel)))
    out.append(field(L, Lr, 'x_odo20_disc_value', 'Discount Value', 'float', stored()))
    out.append('    <!-- purchase_order: discount on the total (percent / fixed amount) and the figures of the totals table -->\n')
    O, Or = 'purchase_order', 'purchase.model_purchase_order'
    out.append(field(O, Or, 'x_odo20_tdisc_mode', 'Total Discount Type', 'selection', stored(sel)))
    out.append(field(O, Or, 'x_odo20_tdisc_value', 'Total Discount', 'float', stored()))
    for name in TOTALS:
        out.append(field(O, Or, name, TOTAL_DESC[name], 'float', computed(PO_DEPENDS, total_code(name))))
    out.append('    <!-- the way of each discount shown to the user (settings of the section + permissions) -->\n')
    out.append(field(O, Or, 'x_odo20_ld_allowed', 'Line discount shown', 'char', computed('state', allowed_code('ld'))))
    out.append(field(O, Or, 'x_odo20_td_allowed', 'Total discount shown', 'char', computed('state', allowed_code('td'))))
    out.append(field(L, Lr, 'x_odo20_ld_cfg', 'Line discount way', 'char', computed('order_id', '''for line in self:
    line['x_odo20_ld_cfg'] = line.order_id.x_odo20_ld_allowed or \'\'''')))
    out.append('</odoo>\n')
    return ''.join(out)

LINE_ACTION = '''# Skye: discount of the line entered as a percent or as a fixed amount on the line total -> Odoo discount (%)
for line in (record if env.context.get('onchange_self') else records):
    mode = line.x_odo20_disc_mode
    if not mode:
        continue
    value = line.x_odo20_disc_value or 0.0
    if mode == 'fixed':
        base = (line.product_qty or 0.0) * (line.price_unit or 0.0)
        pct = value / base * 100.0 if base else 0.0
    else:
        pct = value
    pct = max(0.0, min(100.0, pct))
    if abs((line.discount or 0.0) - pct) > 1e-9:
        if env.context.get('onchange_self'):
            action = {'value': {'discount': pct}}
        else:
            line.write({'discount': pct})'''

BILL_ACTION = '''# Skye: discount on the total of a purchase invoice
# The bill is not changed (lines, VAT, total with VAT). When it is posted, a discount entry is made in the miscellaneous
# journal: debit the payable of the vendor, credit the discount received account, and it is reconciled with the bill:
# the company owes the vendor the net. Reset to draft / cancel: the discount entry is removed.
for move in records:
    if move.move_type != 'in_invoice':
        continue
    company = move.company_id
    # bill made from a purchase order: take its discounts once. The discount on the total in proportion to what is
    # billed (the total with VAT of the bill / of the order), the way and the value of the discount of each line
    if move.state == 'draft' and not move.x_odo20_tdisc_adopted and move.invoice_line_ids.purchase_line_id:
        orders = move.invoice_line_ids.purchase_line_id.order_id
        vals = {'x_odo20_tdisc_adopted': True}
        if len(orders) == 1 and orders.x_odo20_tdisc_amount and not move.x_odo20_tdisc_value and orders.x_odo20_gross:
            ratio = min(1.0, move.x_odo20_gross / orders.x_odo20_gross) if move.x_odo20_gross else 0.0
            amount = move.currency_id.round(orders.x_odo20_tdisc_amount * ratio)
            if amount:
                vals.update({'x_odo20_tdisc_mode': 'fixed', 'x_odo20_tdisc_value': amount})
        commands = []
        for line in move.invoice_line_ids:
            pline = line.purchase_line_id
            if pline and pline.x_odo20_disc_mode and not line.x_odo20_disc_mode:
                value = pline.x_odo20_disc_value or 0.0
                if pline.x_odo20_disc_mode == 'fixed' and pline.product_qty:
                    # an amount on the line total: the part of the billed quantity
                    value = value * (line.quantity or 0.0) / pline.product_qty
                commands.append((1, line.id, {'x_odo20_disc_mode': pline.x_odo20_disc_mode, 'x_odo20_disc_value': value}))
        if commands:
            vals['invoice_line_ids'] = commands
        move.write(vals)
    # typed without the screen: the way of the section
    if move.state == 'draft' and move.x_odo20_tdisc_value and not move.x_odo20_tdisc_mode and move.x_odo20_td_allowed:
        move.write({'x_odo20_tdisc_mode': move.x_odo20_td_allowed})
    entry = move.x_odo20_tdisc_move_id
    # a link copied from another bill (duplicate made before 20_153 20.0.1.1.2): not the entry of this bill
    if entry and move.name and move.name not in (entry.ref or ''):
        entry = env['account.move']
        move.write({'x_odo20_tdisc_move_id': False})
    if move.state != 'posted':
        if entry:
            entry = entry.sudo()
            entry.line_ids.remove_move_reconcile()
            if entry.state == 'posted':
                entry.button_draft()
            entry.unlink()
            move.write({'x_odo20_tdisc_move_id': False})
        continue
    amount = move.x_odo20_tdisc_amount
    if entry or not amount:
        continue
    cfg = env.ref('20_253_purchase_discount.disc_cfg_275', raise_if_not_found=False)
    account = (cfg.x_account_id if cfg else False) or company.account_journal_early_pay_discount_gain_account_id
    journal = (cfg.x_journal_id if cfg else False) or env['account.journal'].sudo().search([('type', '=', 'general'), ('company_id', 'in', company.ids)], limit=1)
    if not account or not journal:
        raise UserError('حدد حساب «خصم مكتسب» ودفتر القيود في إعدادات الخصم (ترس قائمة فواتير المشتريات ← الإعدادات ← الخصم).')
    payables = move.line_ids.filtered(lambda l: l.account_id.account_type == 'liability_payable' and not l.reconciled)
    if not payables:
        continue
    pay_account = payables[0].account_id
    date = move.invoice_date or move.date
    balance = move.currency_id._convert(amount, company.currency_id, company, date)
    label = 'خصم على الإجمالي / Total Discount — %s' % move.name
    partner = move.commercial_partner_id
    entry = env['account.move'].sudo().create({
        'move_type': 'entry',
        'journal_id': journal.id,
        'date': date,
        'ref': label,
        'company_id': company.id,
        'line_ids': [
            (0, 0, {'account_id': pay_account.id, 'partner_id': partner.id, 'name': label,
                    'currency_id': move.currency_id.id, 'amount_currency': amount, 'balance': balance}),
            (0, 0, {'account_id': account.id, 'partner_id': partner.id, 'name': label,
                    'currency_id': move.currency_id.id, 'amount_currency': -amount, 'balance': -balance}),
        ],
    })
    entry.action_post()
    (payables + entry.line_ids.filtered(lambda l: l.account_id == pay_account)).reconcile()
    move.write({'x_odo20_tdisc_move_id': entry.id})'''

MODE_ACTION = '''for doc in (record if env.context.get('onchange_self') else records):
    mode = doc.x_odo20_td_allowed
    if mode and doc.x_odo20_tdisc_mode != mode:
        if env.context.get('onchange_self'):
            action = {'value': {'x_odo20_tdisc_mode': mode}}
        else:
            doc.write({'x_odo20_tdisc_mode': mode})'''

PO_SAVE_ACTION = '''# Skye: discount on the total of the purchase order typed without the screen takes the way of the section
for order in records:
    if order.x_odo20_tdisc_value and not order.x_odo20_tdisc_mode and order.x_odo20_td_allowed:
        order.write({'x_odo20_tdisc_mode': order.x_odo20_td_allowed})'''

def refs(*names):
    return '[(6, 0, [%s])]' % ', '.join("ref('%s')" % n for n in names)

def automation_xml():
    pol = ['purchase.field_purchase_order_line__product_qty', 'purchase.field_purchase_order_line__price_unit',
           'field_purchase_order_line__x_odo20_disc_mode', 'field_purchase_order_line__x_odo20_disc_value',
           'purchase.field_purchase_order_line__product_id']
    return '''<?xml version="1.0" encoding="utf-8"?>
<odoo>
    <!-- Generated by _dev/tools/build_purchase_discount.py -->
    <!-- purchase_order_line: discount of the line (percent / fixed amount) -->
    <record id="action_pol_line_discount" model="ir.actions.server">
        <field name="name">Skye: line discount (purchase_order_line)</field>
        <field name="model_id" ref="purchase.model_purchase_order_line"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[%(line)s]]></field>
    </record>
    <record id="automation_pol_line_discount_ui" model="base.automation">
        <field name="name">Skye: line discount in the screen (purchase_order_line)</field>
        <field name="model_id" ref="purchase.model_purchase_order_line"/>
        <field name="trigger">on_change</field>
        <field name="on_change_field_ids" eval="%(pol)s"/>
        <field name="action_server_ids" eval="[(6, 0, [ref('action_pol_line_discount')])]"/>
    </record>
    <record id="automation_pol_line_discount_save" model="base.automation">
        <field name="name">Skye: line discount on save (purchase_order_line)</field>
        <field name="model_id" ref="purchase.model_purchase_order_line"/>
        <field name="trigger">on_create_or_write</field>
        <field name="trigger_field_ids" eval="%(pol)s"/>
        <field name="action_server_ids" eval="[(6, 0, [ref('action_pol_line_discount')])]"/>
    </record>
    <!-- purchase order: discount on the total (only figures: no line, no entry) -->
    <record id="action_po_total_discount" model="ir.actions.server">
        <field name="name">Skye: discount on the total (purchase order)</field>
        <field name="model_id" ref="purchase.model_purchase_order"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[%(po_save)s]]></field>
    </record>
    <record id="automation_po_total_discount" model="base.automation">
        <field name="name">Skye: discount on the total (purchase order)</field>
        <field name="model_id" ref="purchase.model_purchase_order"/>
        <field name="trigger">on_create_or_write</field>
        <field name="trigger_field_ids" eval="[(6, 0, [ref('field_purchase_order__x_odo20_tdisc_value')])]"/>
        <field name="action_server_ids" eval="[(6, 0, [ref('action_po_total_discount')])]"/>
    </record>
    <!-- purchase_order: the discount on the total typed in the screen takes the way of the section (percent / amount) -->
    <record id="action_po_tdisc_mode" model="ir.actions.server">
        <field name="name">Skye: type of the discount on the total (purchase_order)</field>
        <field name="model_id" ref="purchase.model_purchase_order"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[%(mode)s]]></field>
    </record>
    <record id="automation_po_tdisc_mode" model="base.automation">
        <field name="name">Skye: type of the discount on the total (purchase_order)</field>
        <field name="model_id" ref="purchase.model_purchase_order"/>
        <field name="trigger">on_change</field>
        <field name="on_change_field_ids" eval="[(6, 0, [ref('field_purchase_order__x_odo20_tdisc_value')])]"/>
        <field name="action_server_ids" eval="[(6, 0, [ref('action_po_tdisc_mode')])]"/>
    </record>
    <!-- purchase invoice: discount on the total -> discount entry reconciled with the bill when posted -->
    <record id="action_bill_total_discount" model="ir.actions.server">
        <field name="name">Skye: discount on the total (purchase invoice)</field>
        <field name="model_id" ref="account.model_account_move"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[%(bill)s]]></field>
    </record>
    <record id="automation_bill_total_discount" model="base.automation">
        <field name="name">Skye: discount on the total (purchase invoice)</field>
        <field name="model_id" ref="account.model_account_move"/>
        <field name="trigger">on_create_or_write</field>
        <field name="trigger_field_ids" eval="[(6, 0, [ref('account.field_account_move__state'), ref('account.field_account_move__invoice_line_ids'), ref('20_153_sales_discount.field_account_move__x_odo20_tdisc_value')])]"/>
        <field name="action_server_ids" eval="[(6, 0, [ref('action_bill_total_discount')])]"/>
    </record>
</odoo>
''' % dict(line=LINE_ACTION, pol=refs(*pol), po_save=PO_SAVE_ACTION, mode=MODE_ACTION, bill=BILL_ACTION)

SETTINGS = '''<?xml version="1.0" encoding="utf-8"?>
<odoo>
    <!-- Generated by _dev/tools/build_purchase_discount.py -->
    <!-- Discount settings of the purchase sections (model x_odo20_disc_cfg of 20_153_sales_discount): purchase orders 250,
         purchase invoices 275. Edited in the settings page of the section (gear of the list > Settings > "Discount"). -->
    <record id="disc_cfg_250" model="x_odo20_disc_cfg" forcecreate="True">
        <field name="x_name">المشتريات / Purchases</field>
        <field name="x_section">250</field>
        <field name="x_line_mode">fixed</field>
        <field name="x_total_mode">fixed</field>
    </record>
    <record id="disc_cfg_275" model="x_odo20_disc_cfg" forcecreate="True">
        <field name="x_name">فواتير المشتريات / Purchase Invoices</field>
        <field name="x_section">275</field>
        <field name="x_line_mode">fixed</field>
        <field name="x_total_mode">fixed</field>
    </record>
    <function model="ir.model.data" name="write">
        <value model="ir.model.data" search="[('module', '=', '20_253_purchase_discount'), ('name', 'in', ['disc_cfg_250', 'disc_cfg_275'])]"/>
        <value eval="{'noupdate': True}"/>
    </function>

    <!-- purchase invoices: the account (discount received) and the journal of the discount entry -->
    <record id="view_x_odo20_disc_cfg_form_purchase" model="ir.ui.view">
        <field name="name">x_odo20_disc_cfg.form.20_253_purchase_discount</field>
        <field name="model">x_odo20_disc_cfg</field>
        <field name="inherit_id" ref="20_153_sales_discount.view_x_odo20_disc_cfg_form"/>
        <field name="arch" type="xml">
            <xpath expr="//div[hasclass('o_odo20_dc_acc')]" position="after">
                <div class="o_odo20_dc_box o_odo20_dc_acc" invisible="x_section != '275'">
                    <div class="o_odo20_dc_title">قيد الخصم على الإجمالي <span>Total discount entry</span></div>
                    <div class="o_odo20_dc_hint">
                        لا تتغير فاتورة المشتريات نفسها. عند ترحيلها يُنشأ قيد خصم ويُسوّى معها، فيصبح المستحق للمورد هو الصافي.
                        إذا تُركت الخانات فارغة، يُستخدم حساب «أرباح الخصم النقدي» الخاص بالشركة، وأول دفتر عمليات متنوعة.
                    </div>
                    <div class="o_odo20_dc_fields">
                        <div><label for="x_account_id" string="حساب الخصم المكتسب"/><field name="x_account_id" domain="[('account_type', 'in', ('income', 'income_other'))]" options="{'no_create': True}"/></div>
                        <div><label for="x_journal_id" string="دفتر القيد"/><field name="x_journal_id" domain="[('type', '=', 'general')]" options="{'no_create': True}"/></div>
                    </div>
                </div>
            </xpath>
        </field>
    </record>
    <record id="action_disc_cfg_250" model="ir.actions.act_window">
        <field name="name">إعدادات الخصم — المشتريات</field>
        <field name="res_model">x_odo20_disc_cfg</field>
        <field name="view_mode">form</field>
        <field name="res_id" ref="disc_cfg_250"/>
        <field name="view_id" ref="20_153_sales_discount.view_x_odo20_disc_cfg_form"/>
    </record>
    <record id="action_disc_cfg_275" model="ir.actions.act_window">
        <field name="name">إعدادات الخصم — فواتير المشتريات</field>
        <field name="res_model">x_odo20_disc_cfg</field>
        <field name="view_mode">form</field>
        <field name="res_id" ref="disc_cfg_275"/>
        <field name="view_id" ref="20_153_sales_discount.view_x_odo20_disc_cfg_form"/>
    </record>
</odoo>
'''

def money(name):
    return '<field name="%s" widget="monetary" options="{\'currency_field\': \'currency_id\'}" readonly="1"/>' % name

VIEWS = '''<?xml version="1.0" encoding="utf-8"?>
<odoo>
    <!-- Generated by _dev/tools/build_purchase_discount.py -->
    <!-- RFQ / purchase order (screen of 20_250_purchase_dashboard): discount of the lines by percent or fixed amount,
         discount on the total in the totals table, the Total of the top = the net due -->
    <record id="view_purchase_form_purchase_discount" model="ir.ui.view">
        <field name="name">purchase.order.form.20_253_purchase_discount</field>
        <field name="model">purchase.order</field>
        <field name="inherit_id" ref="20_250_purchase_dashboard.view_purchase_form_s250_screen"/>
        <field name="priority">120</field>
        <field name="arch" type="xml">
            <xpath expr="//div[hasclass('o_odo20_ig_total')]/field[@name='amount_total']" position="replace">
                %(net)s
            </xpath>
            <xpath expr="//div[hasclass('o_odo20_ig_total')]" position="inside">
                <field name="x_odo20_ld_allowed" invisible="1"/>
                <field name="x_odo20_td_allowed" invisible="1"/>
            </xpath>

            <!-- lines: discount by percent or by amount (widget odo20_line_discount of 20_153), the way of the section -->
            <xpath expr="//field[@name='order_line']/list/field[@name='discount']" position="attributes">
                <attribute name="widget">odo20_line_discount</attribute>
                <attribute name="string">Discount</attribute>
                <attribute name="column_invisible">not parent.x_odo20_ld_allowed</attribute>
            </xpath>
            <xpath expr="//field[@name='order_line']/list/field[@name='discount']" position="before">
                <field name="x_odo20_disc_mode" column_invisible="1"/>
                <field name="x_odo20_disc_value" column_invisible="1"/>
                <field name="x_odo20_ld_cfg" column_invisible="1"/>
            </xpath>

            <!-- totals table: line discounts, then the discount on the total and the net due -->
            <xpath expr="//table[hasclass('o_odo20_tt_table')]//field[@name='x_odo20_amount_before_discount']" position="replace">
                %(before)s
            </xpath>
            <xpath expr="//table[hasclass('o_odo20_tt_table')]//field[@name='x_odo20_amount_discount']" position="replace">
                %(ldisc)s
            </xpath>
            <xpath expr="//table[hasclass('o_odo20_tt_table')]//field[@name='amount_untaxed']" position="replace">
                %(untaxed)s
            </xpath>
            <xpath expr="//table[hasclass('o_odo20_tt_table')]//td[text()='مبلغ الخصم']" position="replace">
                <td class="o_odo20_tt_ar">خصم البنود</td>
            </xpath>
            <xpath expr="//table[hasclass('o_odo20_tt_table')]//td[text()='Discount']" position="replace">
                <td class="o_odo20_tt_en">Line Discounts</td>
            </xpath>
            <xpath expr="//table[hasclass('o_odo20_tt_table')]//tr[hasclass('o_odo20_tt_total')]" position="replace">
                        <tr class="o_odo20_tt_total" invisible="x_odo20_td_allowed or x_odo20_tdisc_amount">
                            <td class="o_odo20_tt_ar">الإجمالي مع الضريبة</td>
                            <td class="o_odo20_tt_v">%(gross)s</td>
                            <td class="o_odo20_tt_en">Total (Incl. VAT)</td>
                        </tr>
                        <tr invisible="not (x_odo20_td_allowed or x_odo20_tdisc_amount)">
                            <td class="o_odo20_tt_ar">الإجمالي مع الضريبة</td>
                            <td class="o_odo20_tt_v">%(gross)s</td>
                            <td class="o_odo20_tt_en">Total (Incl. VAT)</td>
                        </tr>
                        <tr class="o_odo20_tt_tdisc" invisible="not (x_odo20_td_allowed or x_odo20_tdisc_amount)">
                            <td class="o_odo20_tt_ar">خصم على الإجمالي</td>
                            <td class="o_odo20_tt_v">
                                <div class="o_odo20_tdisc_in">
                                    <field name="x_odo20_tdisc_mode" invisible="1"/>
                                    <field name="x_odo20_tdisc_value" readonly="state == 'cancel' or locked or not x_odo20_td_allowed"/>
                                    <span class="o_odo20_tdisc_way" invisible="not ((x_odo20_tdisc_value and x_odo20_tdisc_mode == 'percent') or (not x_odo20_tdisc_value and x_odo20_td_allowed == 'percent'))">%%</span>
                                    <span class="o_odo20_tdisc_way fixed" invisible="(x_odo20_tdisc_value and x_odo20_tdisc_mode == 'percent') or (not x_odo20_tdisc_value and x_odo20_td_allowed == 'percent')">قيمة</span>
                                    <span class="o_odo20_tdisc_amt">−%(tdisc)s</span>
                                </div>
                            </td>
                            <td class="o_odo20_tt_en">Total Discount</td>
                        </tr>
                        <tr class="o_odo20_tt_total" invisible="not (x_odo20_td_allowed or x_odo20_tdisc_amount)">
                            <td class="o_odo20_tt_ar">الصافي المستحق</td>
                            <td class="o_odo20_tt_v">%(net)s</td>
                            <td class="o_odo20_tt_en">Net Due</td>
                        </tr>
            </xpath>
        </field>
    </record>
</odoo>
''' % dict(net=money('x_odo20_net'), before=money('x_odo20_before_ldisc'), ldisc=money('x_odo20_ldisc'),
           untaxed=money('x_odo20_untaxed_net'), gross=money('x_odo20_gross'), tdisc=money('x_odo20_tdisc_amount'))

def main():
    for sub in ('data', 'views', 'static/description', 'i18n'):
        os.makedirs(os.path.join(D, sub), exist_ok=True)
    shutil.copy(ICON, os.path.join(D, 'static/description/icon.png'))
    open(os.path.join(D, '__init__.py'), 'w').write('# -*- coding: utf-8 -*-\n# Data-only module (no Python code). This file lets Odoo load the module from the server addons path too.\n')
    open(os.path.join(D, '__manifest__.py'), 'w').write(MANIFEST % dict(version=VERSION))
    open(os.path.join(D, 'data/settings.xml'), 'w').write(SETTINGS)
    open(os.path.join(D, 'data/fields.xml'), 'w').write(fields_xml())
    open(os.path.join(D, 'data/automation.xml'), 'w').write(automation_xml())
    open(os.path.join(D, 'views/purchase_views.xml'), 'w').write(VIEWS)
    print('built', MOD)

if __name__ == '__main__':
    main()
