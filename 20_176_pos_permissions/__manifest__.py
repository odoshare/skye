# -*- coding: utf-8 -*-
{
    'name': '176 · Permissions: Point of Sale',
    'summary': 'Permissions tab "Point of Sale": access, assigned points of sale, register at login, open / close, discount, returns, price, cash in / out, delete, own orders, settings, send the receipt',
    'description': 'Numbered permissions 1001-1013 of the Point of Sale section, enforced on the server and on the register screen.',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Skye/Sections',
    'version': '20.0.1.1.1',
    'depends': ['20_001_base', '20_002_permissions', '20_059_branding', 'point_of_sale'],
    'data': [
        'views/pos_brand.xml',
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
