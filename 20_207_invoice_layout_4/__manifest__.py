# -*- coding: utf-8 -*-
{
    'name': '207 · Sales Invoice Layout 4 (Tax Invoice 4)',
    'summary': 'Bilingual (Arabic / English) ZATCA compliant tax invoice print for Saudi Arabia',
    'description': """
Bilingual ZATCA Tax Invoice - design 4 (light blue)
==============================================
Adds the print options "Invoice 4 R" (right to left) and "Invoice 4 L" (left to right) to customer invoices and credit notes:
a light blue design: the seller's tax data and a title box with the invoice data, buyer and payment / delivery
cards, a light grid of lines, the totals with the grand total in the design colour and a dashed QR box.

* All the ZATCA phase 1 data: titles (Tax Invoice / Simplified / Return / Debit Note), seller and buyer VAT numbers,
  issue date and time, supply date, taxable amount, VAT rate and amount per line, totals, QR code (l10n_sa)
* Header and footer from the program (Settings > Design, 20_100_print_design)
* Its own settings (Accounting > Configuration > Invoice 4 Settings) and its own indigo Print button
* Only one invoice design replaces Odoo's prints: turning the option on here turns it off in Tax Invoice 1

Data-only module.
""",
    'version': '20.0.1.3.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', 'l10n_sa', 'base_automation'],
    'data': [
        'data/settings_model.xml',
        'data/banks.xml',
        'data/settings_data.xml',
        'views/settings_views.xml',
        'report/paperformat.xml',
        'report/report_invoice_zatca.xml',
        'report/report_actions.xml',
        'views/move_views.xml',
        'data/design_sync.xml',
        'data/i18n_selections.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_207_invoice_layout_4/static/src/print_button.scss',
        ],
    },
    'installable': True,
    'application': False,
}
