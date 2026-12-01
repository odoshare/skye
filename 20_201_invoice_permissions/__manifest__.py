# -*- coding: utf-8 -*-
{
    'name': '201 · Permissions: Sales invoices',
    'summary': 'Permissions tab "Sales invoices": access, create, edit, post, send, payment, returns, reset, cancel, delete, own documents, price, discount, taxes',
    'description': 'Numbered permissions 301-316 of the Sales invoices, enforced on the server (rules and restrictions).',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Skye/Sections',
    'version': '20.0.1.10.0',
    'depends': ['20_001_base', '20_002_permissions', 'account', 'sale'],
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
    'assets': {
        'web.assets_backend': [
            '20_201_invoice_permissions/static/src/refund_new.js',
        ],
    },
    'installable': True,
    'application': False,
}
