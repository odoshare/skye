# -*- coding: utf-8 -*-
{
    'name': '203 · Sales Invoice Options',
    'summary': 'Sales invoice: boxes shown or hidden, default payment terms / salesperson, locked terms / salesperson / taxes / price',
    'description': """
Skye Sales Invoice Options
==========================
Settings page of the sales invoices (gear of the list):

* Tab "Shown boxes": due date, salesperson, reference / PO number shown or hidden.
* Tab "Default values": default payment terms and salesperson, each one lockable; taxes and price of the lines
  lockable.

A user changes a value only with his permission (329 payment terms, 330 salesperson, 316 taxes, 314 price) and when it
is not locked in these settings.

Data-only module.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', 'base_automation', '20_134_invoice_form', '20_201_invoice_permissions'],
    'data': [
        'data/options.xml',
        'views/views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_203_invoice_options/static/src/options.scss',
        ],
    },
    'installable': True,
    'application': False,
}
