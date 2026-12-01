# -*- coding: utf-8 -*-
{
    'name': '278 · Vendor Bill Options',
    'summary': 'Vendor bill: boxes shown or hidden, default payment terms, locked terms / taxes / price',
    'description': """
Skye Vendor Bill Options
========================
Settings page of the vendor bills (gear of the list):

* Tab "Shown boxes": due date and vendor bill number shown or hidden.
* Tab "Default values": default payment terms, lockable; taxes and price of the lines lockable.

A user changes a value only with his permission (426 payment terms, 416 taxes, 414 price) and when it is not locked
in these settings.

Data-only module.
""",
    'version': '20.0.1.1.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', 'base_automation', '20_134_invoice_form', '20_276_bill_permissions'],
    'data': [
        'data/options.xml',
        'views/views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_278_bill_options/static/src/options.scss',
        ],
    },
    'installable': True,
    'application': False,
}
