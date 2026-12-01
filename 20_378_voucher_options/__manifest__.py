# -*- coding: utf-8 -*-
{
    'name': '378 · Voucher Options',
    'summary': 'Receipts / payment vouchers: default journal and payment method, lockable',
    'description': """
Skye Voucher Options
====================
Settings page of the receipts and of the payment vouchers (gear of the list), tab "Default values": default journal
(Receive In / Pay From) and default payment method, each one lockable.

A user changes a value only with his permission (816 journal, 817 payment method) and when it is not locked in these
settings.

Data-only module.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', 'base_automation', '20_134_invoice_form', '20_376_voucher_permissions'],
    'data': [
        'data/options.xml',
        'views/views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_378_voucher_options/static/src/options.scss',
        ],
    },
    'installable': True,
    'application': False,
}
