# -*- coding: utf-8 -*-
{
    'name': '377 · Voucher Layout (Voucher 1)',
    'summary': 'Modern bilingual (Arabic / English) print of receipt vouchers, payment vouchers and internal transfers, with a Print button and settings',
    'description': """
Voucher - design 1
==================
Adds "Voucher 1 R" (right to left) and "Voucher 1 L" (left to right) to the payments:

* Receipt Voucher / Payment Voucher / Internal Transfer (Arabic + English), each in its colour
  (green, red, purple by default; editable in the settings)
* Number, date, payment method; received from / paid to (with VAT number), or from journal / to journal
* The amount in a large card with the Saudi Riyal symbol, and the amount in words (Arabic and English)
* "Being" (memo), the paid invoices / bills, notes, signatures (Accountant, Manager, Receiver)
* Header and footer from the "Design" module (Settings > Design) when installed
* Settings (Accounting > Configuration, and the "Vouchers" tab of "Documents Settings"): colours, scaling,
  amount in words, paid invoices, signatures, notes, Print button and its direction (R / L)
* "Print" button in the vouchers, in the colour of the voucher

Data-only module: can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.0.3',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', 'base_automation'],
    'data': [
        'data/takeover.xml',
        'data/settings_model.xml',
        'data/settings_data.xml',
        'views/settings_views.xml',
        'report/paperformat.xml',
        'report/report_voucher.xml',
        'report/report_actions.xml',
        'views/payment_views.xml',
        'data/design_sync.xml',
        'data/i18n_selections.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_377_voucher_layout/static/src/print_button.scss',
        ],
    },
    'installable': True,
    'application': False,
}
