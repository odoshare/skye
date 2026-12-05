# -*- coding: utf-8 -*-
{
    'name': '277 · Bill Layout (Purchase Invoice 1)',
    'summary': 'Bilingual (Arabic / English) purchase invoice print: vendor details, company name and VAT, vendor bill number, no QR, signature of the person in charge',
    'description': """
Purchase Invoice - design 1
===========================
Adds "Purchase Invoice 1 R" (right to left) and "Purchase Invoice 1 L" (left to right) to vendor bills and refunds
(the purchase invoice records the vendor's sales invoice):

* Purchase Invoice / Purchase Return titles (Arabic + English)
* Invoice number, vendor bill number, invoice and receipt dates, due date, reference, payment terms
* Vendor: all its details (name, address, VAT, C.R., phone, e-mail); buyer (the company): name and VAT number
* Lines with taxable amount, VAT rate, VAT amount and total; totals with the Saudi Riyal symbol
* No QR code; one signature: the person in charge
* Header and footer from the "Design" module (Settings > Design) when installed
* Settings (Accounting > Configuration, and "Documents Settings"): colour (blue of the purchases by default),
  label / content scaling, blue Print button in purchase invoices and its direction (R / L), terms and conditions
* Purchase invoices list: the vendor bill number column is named "Source Document"

Data-only module: can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.1.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', 'base_automation'],
    'data': [
        'data/settings_model.xml',
        'data/settings_data.xml',
        'views/settings_views.xml',
        'report/paperformat.xml',
        'report/report_purchase_invoice.xml',
        'report/report_actions.xml',
        'views/move_views.xml',
        'data/design_sync.xml',
        'data/i18n_selections.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_277_bill_layout/static/src/print_button.scss',
        ],
    },
    'installable': True,
    'application': False,
}
