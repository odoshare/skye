# -*- coding: utf-8 -*-
{
    'name': '178 · Point of Sale: Print Options',
    'summary': 'The print window of the register: "Print simplified receipt" and "Print A4 tax invoice"',
    'description': """
Point of Sale: Print Options
============================
The print window after the payment (and from the orders) offers:

* Print simplified receipt: the receipt of the register (simplified tax invoice).
* Print A4 tax invoice: the order is invoiced if it is not yet (its customer, by default the cash customer),
  then the A4 tax invoice is downloaded as PDF.
* Gift receipt: unchanged, only when it is enabled in the point of sale settings.

Odoo's "Full Receipt" and "Simplified Receipt" (a receipt without the lines) are no longer offered.

Data-only module (no Python).
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'point_of_sale'],
    'data': [],
    'assets': {
        'point_of_sale._assets_pos': [
            '20_178_pos_print_options/static/src/print_options.js',
        ],
    },
    'installable': True,
    'application': False,
}
