# -*- coding: utf-8 -*-
{
    'name': '252 · Purchase Order Layout (Purchase Order R / L)',
    'summary': 'Bilingual (Arabic / English) request for quotation / purchase order print matching Tax Invoice A',
    'description': """
Bilingual Purchase Order - R / L
================================
Adds two print options to requests for quotation and purchase orders:

* "Purchase Order R": right-to-left layout (columns start from the right)
* "Purchase Order L": left-to-right layout

* Independent module with its own settings screen
  (Purchase > Configuration > Purchase Order Settings, and the gear of the purchases list > Settings > Print):
  color, bank details, terms and conditions, label and content font scaling
* Title "Request for Quotation" (draft / sent) or "Purchase Order" (confirmed)
* Order number, order date, expected arrival, vendor reference and payment terms
* Buyer (the company) and vendor details, lines with VAT, totals with the official Saudi Riyal symbol
* Buyer / vendor signature boxes

Data-only module: can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.0.5',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'purchase', 'base_automation'],
    'data': [
        'data/settings_model.xml',
        'data/settings_data.xml',
        'views/settings_views.xml',
        'report/paperformat.xml',
        'report/report_purchase.xml',
        'report/report_actions.xml',
        'views/order_views.xml',
        'data/design_sync.xml',
        'data/i18n_selections.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_252_purchase_layout/static/src/print_button.scss',
        ],
    },
    'installable': True,
    'application': False,
}
