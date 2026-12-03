"""Generates skye20/mods/20_176_pos_permissions (permissions tab "Point of Sale", 1001-1012)."""
import os, sys, shutil
sys.path.insert(0, os.path.dirname(__file__))
from permgen import *

MOD = '20_176_pos_permissions'
D = '/home/claude/skye20/mods/' + MOD
SEC = 'pos'
PC, PS, PO = 'pos.config', 'pos.session', 'pos.order'
SPECS = [
    (1001, 'pos_access', SEC, 'general', 'الدخول لنقاط البيع', 'Access the points of sale', PC + ':read'),
    (1002, 'pos_open_session', SEC, 'general', 'فتح جلسة (فتح الكاشير)', 'Open a session (open the register)', PS + ':create'),
    (1003, 'pos_close_session', SEC, 'general', 'إغلاق الجلسة', 'Close the session', PS + ':write'),
    (1004, 'pos_discount', SEC, 'general', 'إعطاء خصم على البنود', 'Give a discount on the lines', PO + ':create'),
    (1005, 'pos_refund', SEC, 'general', 'المرتجعات (إرجاع منتجات أو كمية بالسالب)', 'Returns (refund products or negative quantities)', PO + ':create'),
    (1006, 'pos_price', SEC, 'custom', 'تغيير السعر في الكاشير (بدونها: سعر المنتج ثابت)', 'Change the price at the register (without it: the product price is fixed)', 'group:point_of_sale.group_pos_manager'),
    (1007, 'pos_cash_move', SEC, 'custom', 'إدخال وسحب نقدية من الصندوق', 'Put money in / take money out of the cash drawer', PS + ':write'),
    (1008, 'pos_order_delete', SEC, 'custom', 'حذف أو إلغاء طلب في الكاشير', 'Delete or cancel an order at the register', PO + ':unlink'),
    (1009, 'pos_all_configs', SEC, 'custom', 'كل نقاط البيع (بدونها: نقاط البيع المخصصة له فقط)', 'All points of sale (without it: only those assigned to him)', PC + ':read'),
    (1010, 'pos_direct', SEC, 'custom', 'الدخول مباشرة لشاشة الكاشير عند تسجيل الدخول', 'Go straight to the register screen at login', 'none:none'),
    (1011, 'pos_all_orders', SEC, 'custom', 'مشاهدة طلبات وجلسات المستخدمين الآخرين (بدونها: طلباته فقط)', 'See the orders and sessions of other users (without it: only his own)', PO + ':read'),
    (1012, 'pos_config_edit', SEC, 'custom', 'إنشاء وتعديل إعدادات نقاط البيع', 'Create and edit point of sale settings', 'group:point_of_sale.group_pos_manager'),
    (1013, 'pos_send_receipt', SEC, 'custom', 'إرسال الإيصال (زر «إرسال الإيصال»)', 'Send the receipt ("Send Receipt" button)', 'none:none'),
]
JS_CODES = ['pos_open_session', 'pos_close_session', 'pos_discount', 'pos_refund', 'pos_price', 'pos_cash_move', 'pos_order_delete']

if os.path.exists(D):
    shutil.rmtree(D)
os.makedirs(D)
w(D + '/security/groups.xml', groups_xml(MOD, 'Point of Sale', SPECS))
w(D + '/data/catalog.xml', catalog_xml(MOD, SPECS))
w(D + '/i18n/ar.po', po_file(MOD, 'Point of Sale', 'نقاط البيع', [
    ('Assigned points of sale', 'نقاط البيع المخصصة له', 'view_users_form_' + MOD),
    ('Used by 1009 (when it is not ticked) and 1010: the register opened at login is the first of them.', 'تُستخدم مع 1009 (عندما تكون غير مفعّلة) ومع 1010: الكاشير الذي يُفتح عند الدخول هو أولها.', 'view_users_form_' + MOD)]))

# the user's assigned points of sale (1009 / 1010)
w(D + '/data/fields.xml', HEAD + '''    <!-- The points of sale assigned to the user: 1009 (only these) and 1010 (the register opened at login) -->
    <record id="field_res_users__x_odo20_pos_config_ids" model="ir.model.fields">
        <field name="model_id" ref="base.model_res_users"/>
        <field name="name">x_odo20_pos_config_ids</field>
        <field name="field_description">Assigned Points of Sale</field>
        <field name="ttype">many2many</field>
        <field name="relation">pos.config</field>
        <field name="relation_table">x_odo20_pos_config_res_users_rel</field>
        <field name="column1">user_id</field>
        <field name="column2">config_id</field>
        <field name="state">manual</field>
    </record>
''' + FOOT)

page = page_xml(MOD, SEC, 'Point of Sale')
page = page.replace('''                <page string="Point of Sale" name="%s">''' % MOD, '''                <page string="Point of Sale" name="%s">
                    <group>
                        <field name="x_odo20_pos_config_ids" string="Assigned points of sale" widget="many2many_tags" options="{'no_create': True}"
                               help="Used by 1009 (when it is not ticked) and 1010: the register opened at login is the first of them."/>
                    </group>''' % MOD)
w(D + '/views/users_page.xml', page)

# ---------------------------------------------------------------- restrictions
assigned = "user.x_odo20_pos_config_ids.ids"
R = [HEAD, '''    <!-- Restrictions (AND-ed for every user; portal users not concerned):
         1001 no point of sale at all, 1009 only the assigned points of sale, 1011 only his own orders / sessions -->
''']
for m, ref, cfg in (('config', 'point_of_sale.model_pos_config', 'id'), ('session', 'point_of_sale.model_pos_session', 'config_id'),
                    ('order', 'point_of_sale.model_pos_order', 'config_id')):
    R.append(restrict('restrict_pos_%s_access' % m, 'Permissions 1001: points of sale (%s)' % m, ref, 'crud',
                      "[(1, '=', 1)] if (%s) else [('id', '=', 0)]" % gate(MOD, 'pos_access')))
    R.append(restrict('restrict_pos_%s_assigned' % m, 'Permissions 1009: assigned points of sale (%s)' % m, ref, 'crud',
                      "[(1, '=', 1)] if (%s) else [('%s', 'in', %s)]" % (gate(MOD, 'pos_all_configs'), cfg, assigned)))
R.append(restrict('restrict_pos_order_own', 'Permissions 1011: own orders', 'point_of_sale.model_pos_order', 'r',
                  "[(1, '=', 1)] if (%s) else [('user_id', '=', user.id)]" % gate(MOD, 'pos_all_orders')))
R.append(restrict('restrict_pos_session_own', 'Permissions 1011: own sessions', 'point_of_sale.model_pos_session', 'r',
                  "[(1, '=', 1)] if (%s) else [('user_id', '=', user.id)]" % gate(MOD, 'pos_all_orders')))
R.append(FOOT)
w(D + '/security/restrictions.xml', ''.join(R))

# ---------------------------------------------------------------- server rules
RU = [HEAD, '''    <!-- Server-side checks. The register screen disables the same buttons (static/src/pos_permissions.js); these
         rules refuse what would arrive anyway (another device, an old screen). Cash in / out is checked on the
         screen only: Odoo also writes cash lines by itself when closing (differences). -->
''']
RU.append(rule(MOD, 'session_open', 'open a session', 'point_of_sale.model_pos_session', 'on_create', '''
if not ok('pos_open_session'):
    deny('pos_open_session')
'''))
RU.append(rule(MOD, 'session_close', 'close the session', 'point_of_sale.model_pos_session', 'on_write', '''
if not ok('pos_close_session'):
    deny('pos_close_session')
''', ['point_of_sale.field_pos_session__state'], "[('state', 'in', ['opening_control', 'opened'])]", "[('state', 'in', ['closing_control', 'closed'])]"))
RU.append(rule(MOD, 'order_lines', 'returns / discounts of the orders', 'point_of_sale.model_pos_order_line', 'on_create_or_write', '''
check_ref, check_disc = not ok('pos_refund'), not ok('pos_discount')
if check_ref or check_disc:
    for line in records:
        if check_ref and (line.refunded_orderline_id or line.qty < 0):
            deny('pos_refund', ' (%s)' % line.product_id.display_name)
        if check_disc and line.discount:
            deny('pos_discount', ' (%s)' % line.product_id.display_name)
''', ['point_of_sale.field_pos_order_line__qty', 'point_of_sale.field_pos_order_line__discount', 'point_of_sale.field_pos_order_line__refunded_orderline_id']))
RU.append(rule(MOD, 'order_unlink', 'delete orders', 'point_of_sale.model_pos_order', 'on_unlink', '''
if not ok('pos_order_delete'):
    deny('pos_order_delete')
'''))
CF = lambda f: 'point_of_sale.field_pos_config__' + f
RU.append(rule(MOD, 'config_create', 'create points of sale', 'point_of_sale.model_pos_config', 'on_create', '''
if not ok('pos_config_edit'):
    deny('pos_config_edit')
'''))
RU.append(rule(MOD, 'config_edit', 'edit point of sale settings', 'point_of_sale.model_pos_config', 'on_write', '''
if not ok('pos_config_edit'):
    for rec in records:
        if rec.create_date != rec.write_date:
            deny('pos_config_edit', ' (%s)' % rec.display_name)
''', [CF(f) for f in ('name', 'payment_method_ids', 'pricelist_id', 'available_pricelist_ids', 'journal_id',
                      'restrict_price_control', 'manual_discount', 'iface_available_categ_ids')]))
# 1010: the user's home action opens his register (the first assigned point of sale)
RU.append(rule(MOD, 'home_action', 'register at login', 'base.model_res_users', 'on_create_or_write', '''
action = env.ref('%s.action_open_my_register')
for u in records.sudo():
    direct = u.x_odo20_perm_enabled and u.has_group('%s.g_pos_direct') and not u.has_group('base.group_system') and u.x_odo20_pos_config_ids
    if direct and u.action_id != action:
        u.write({'action_id': action.id})
    elif not direct and u.action_id == action:
        u.write({'action_id': False})
''' % (MOD, MOD), ['base.field_res_users__group_ids', '20_002_permissions.field_res_users__x_odo20_perm_ids',
                   '20_002_permissions.field_res_users__x_odo20_perm_enabled', 'field_res_users__x_odo20_pos_config_ids']))
RU.append(FOOT)
w(D + '/data/rules.xml', ''.join(RU))

w(D + '/data/actions.xml', HEAD + '''    <!-- 1010: home action of the user = open the register of his first assigned point of sale -->
    <record id="action_open_my_register" model="ir.actions.server">
        <field name="name">Open my register</field>
        <field name="model_id" ref="point_of_sale.model_pos_config"/>
        <field name="state">code</field>
        <field name="code"><![CDATA[
config = env.user.x_odo20_pos_config_ids[:1]
if config:
    action = config.open_ui()
]]></field>
    </record>
''' + FOOT)

w(D + '/static/src/pos_permissions.js', '''/** 20_176_pos_permissions: the register screen follows the user's permissions (tab "Point of Sale" of the user).
 *  The flags are read once at start (user.hasGroup on the hidden groups) and combined with Odoo's own access rights:
 *  discount (1004), returns (1005: refund button, negative quantities), price (1006), cash in / out (1007),
 *  delete / cancel an order (1008), open the register (1002), close the session (1003).
 *  The server refuses the same operations (data/rules.xml). */
import { patch } from "@web/core/utils/patch";
import { user } from "@web/core/user";
import { PosAccessRightPlugin } from "@point_of_sale/app/plugins/access_right_plugin";
import { TicketScreen } from "@point_of_sale/app/screens/ticket_screen/ticket_screen";
import { AlertDialog } from "@web/core/confirmation_dialog/confirmation_dialog";

const CODES = %s;
const MSG = {
    ar: "ليس لديك صلاحية المرتجعات (رقم 1005).",
    en: "You do not have the permission for returns (No. 1005).",
};

patch(PosAccessRightPlugin.prototype, {
    setup() {
        this.odo20Perm = Object.fromEntries(CODES.map((c) => [c, true]));
        super.setup(...arguments);
    },
    async checkAccessRight() {
        await super.checkAccessRight(...arguments);
        try {
            for (const code of CODES) {
                this.odo20Perm[code] = await user.hasGroup(`20_176_pos_permissions.g_${code}`);
            }
        } catch (error) {
            console.error("20_176_pos_permissions: permissions not read", error);
        }
    },
    get disableLinediscount() {
        return super.disableLinediscount || !this.odo20Perm.pos_discount;
    },
    get canApplyDiscount() {
        return super.canApplyDiscount && this.odo20Perm.pos_discount;
    },
    get disablePriceButton() {
        return super.disablePriceButton || !this.odo20Perm.pos_price;
    },
    get canSwitchSign() {
        return super.canSwitchSign && this.odo20Perm.pos_refund;
    },
    get canNegateQuantity() {
        return super.canNegateQuantity && this.odo20Perm.pos_refund;
    },
    get canCashMove() {
        return super.canCashMove && this.odo20Perm.pos_cash_move;
    },
    get canCancelOrder() {
        return super.canCancelOrder && this.odo20Perm.pos_order_delete;
    },
    get canDeleteOrder() {
        return super.canDeleteOrder && this.odo20Perm.pos_order_delete;
    },
    get canOpenRegister() {
        return super.canOpenRegister && this.odo20Perm.pos_open_session;
    },
    get canCloseSession() {
        return super.canCloseSession && this.odo20Perm.pos_close_session;
    },
});

patch(TicketScreen.prototype, {
    async onDoRefund() {
        if (!this.pos.accessRight.odo20Perm.pos_refund) {
            const ar = (user.lang || "").startsWith("ar");
            this.dialog.add(AlertDialog, { body: ar ? MSG.ar : MSG.en });
            return;
        }
        return super.onDoRefund(...arguments);
    },
});
''' % JS_CODES)

w(D + '/__manifest__.py', '''# -*- coding: utf-8 -*-
{
    'name': 'Permissions: Point of Sale',
    'summary': 'Permissions tab "Point of Sale": access, assigned points of sale, register at login, open / close, discount, returns, price, cash in / out, delete, own orders, settings',
    'description': 'Numbered permissions 1001-1012 of the Point of Sale section, enforced on the server and on the register screen.',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Hidden',
    'version': '20.0.1.0.0',
    'depends': ['20_001_base', '20_002_permissions', 'point_of_sale'],
    'data': [
        'security/groups.xml',
        'data/fields.xml',
        'data/catalog.xml',
        'security/restrictions.xml',
        'views/users_page.xml',
        'data/actions.xml',
        'data/rules.xml',
        'data/cleanup.xml',
    ],
    'assets': {
        'point_of_sale._assets_pos': [
            '20_176_pos_permissions/static/src/pos_permissions.js',
        ],
    },
    'installable': True,
    'application': False,
}
''')
w(D + '/data/cleanup.xml', cleanup_xml(MOD, D))
finish(MOD, D)
print('written', D)
