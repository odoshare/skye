# -*- coding: utf-8 -*-
{
    'name': '206 · Sales Invoice Layout 3 (Tax Invoice 3)',
    'summary': 'Bilingual (Arabic / English) ZATCA compliant tax invoice print for Saudi Arabia',
    'description': """
Bilingual ZATCA Tax Invoice - design 3 (classic)
==============================================
Adds the print options "Invoice 3 R" (right to left) and "Invoice 3 L" (left to right) to customer invoices and credit notes:
a classic design: a solid title band, the invoice data in a bordered grid with the QR code, seller and buyer in one
bordered table, lines with a solid header and full borders, bordered totals with the grand total in the design colour.

* All the ZATCA phase 1 data: titles (Tax Invoice / Simplified / Return / Debit Note), seller and buyer VAT numbers,
  issue date and time, supply date, taxable amount, VAT rate and amount per line, totals, QR code (l10n_sa)
* Header and footer from the program (Settings > Design, 20_100_print_design)
* Its own settings (Accounting > Configuration > Invoice 3 Settings) and its own teal Print button
* Only one invoice design replaces Odoo's prints: turning the option on here turns it off in Tax Invoice 1

Data-only module.
""",
    'version': '20.0.1.1.0',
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
            '20_206_invoice_layout_3/static/src/print_button.scss',
        ],
    },
    'installable': True,
    'application': False,
}
