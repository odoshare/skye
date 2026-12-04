# -*- coding: utf-8 -*-
{
    'name': '180 · Point of Sale: Discounts',
    'summary': 'Four kinds of discount on the whole order in the register: % or amount, before tax or on the total',
    'description': """
Point of Sale: Discounts
========================
Settings of the point of sale (Configuration > Settings > Pricing): which discount buttons the register shows,
one, several or all of them:

* Discount % before tax.
* Discount amount before tax (the amount is taken from the total excluding tax).
* Discount % on the total.
* Discount amount on the total (including tax).

The discount is one line per tax (Odoo's global discount, module pos_discount): the tax is reduced with it.
Odoo's single "Discount" button is replaced by these buttons.

Data-only module (no Python).
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'point_of_sale', 'pos_discount'],
    'data': [
        'data/fields.xml',
        'data/setup.xml',
        'views/settings_views.xml',
    ],
    'assets': {
        'point_of_sale._assets_pos': [
            '20_180_pos_discounts/static/src/pos_discounts.js',
            '20_180_pos_discounts/static/src/pos_discounts.xml',
        ],
    },
    'installable': True,
    'application': False,
}
