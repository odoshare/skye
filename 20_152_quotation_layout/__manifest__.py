# -*- coding: utf-8 -*-
{
    'name': '152 · Quotation Layout (Quotation R / L)',
    'summary': 'Bilingual (Arabic / English) quotation print matching Tax Invoice A',
    'description': """
Bilingual Quotation - R / L
===========================
Adds two print options to quotations and sales orders:

* "Quotation R": right-to-left layout (columns start from the right)
* "Quotation L": left-to-right layout

* Independent module with its own settings screen
  (Sales > Configuration > Quotation Settings): color, header/footer images,
  bank details, terms and conditions, label and content font scaling
* Quotation number, date, expiration date, reference and payment terms
* Seller and buyer details, lines with VAT, totals with the official Saudi Riyal symbol
* Salesperson / customer signature boxes

Data-only module: can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.3.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'sale', 'base_automation'],
    'data': [
        'data/settings_model.xml',
        'data/banks.xml',
        'data/settings_data.xml',
        'views/settings_views.xml',
        'report/paperformat.xml',
        'report/report_quotation.xml',
        'report/report_actions.xml',
        'views/order_views.xml',
        'report/odoo_report.xml',
        'data/design_sync.xml',
        'data/i18n_selections.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_152_quotation_layout/static/src/print_button.scss',
        ],
    },
    'installable': True,
    'application': False,
}
