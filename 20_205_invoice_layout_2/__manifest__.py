# -*- coding: utf-8 -*-
{
    'name': '205 · Sales Invoice Layout 2 (Tax Invoice 2)',
    'summary': 'Bilingual (Arabic / English) ZATCA compliant tax invoice print for Saudi Arabia',
    'description': """
Bilingual ZATCA Tax Invoice - design 2 (cards)
==============================================
Adds the print options "Invoice 2 R" (right to left) and "Invoice 2 L" (left to right) to customer invoices and credit notes:
a coloured card with the QR code and the total, the invoice data in tiles, seller / buyer cards with a coloured edge,
a light lines table, the totals with the grand total in the design colour.

* All the ZATCA phase 1 data: titles (Tax Invoice / Simplified / Return / Debit Note), seller and buyer VAT numbers,
  issue date and time, supply date, taxable amount, VAT rate and amount per line, totals, QR code (l10n_sa)
* Header and footer from the program (Settings > Design, 20_100_print_design)
* Its own settings (Accounting > Configuration > Invoice 2 Settings) and its own purple Print button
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
            '20_205_invoice_layout_2/static/src/print_button.scss',
        ],
    },
    'installable': True,
    'application': False,
}
