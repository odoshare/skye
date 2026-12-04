# -*- coding: utf-8 -*-
{
    'name': '141 · Print Options',
    'summary': 'Print button of the documents: a window with Open, Download and Print',
    'description': """
Skye Print Options
==================
Every PDF report (Print menu of the documents, print buttons) opens a small window with three buttons in colours:

* Open: the PDF in a new tab of the browser.
* Download: the PDF file (Odoo's normal behaviour).
* Print: the print window of the browser directly.

And a small "Close" button.

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'web'],
    'data': [],
    'assets': {
        'web.assets_backend': [
            '20_141_print_options/static/src/print_options.scss',
            '20_141_print_options/static/src/print_options.xml',
            '20_141_print_options/static/src/print_options.js',
        ],
    },
    'installable': True,
    'application': False,
}
