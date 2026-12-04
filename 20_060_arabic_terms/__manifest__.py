# -*- coding: utf-8 -*-
{
    'name': '060 · Arabic Terms',
    'summary': 'Arabic wording of the whole program: "اعتماد" instead of Odoo\'s "تصديق" (Validate)',
    'description': """
Arabic Terms
============
* Odoo's Arabic translation uses "تصديق" for Validate (register, invoices, transfers...). Skye uses "اعتماد".
* Screens (backend and point of sale register): the loaded translations are corrected in the browser.
* Database translations (views, field labels and help, selection values, actions): corrected on every
  install / update of this module.

Data-only module (no Python).
""",
    'version': '20.0.1.2.0',
    'category': 'Skye/Interface',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'web', 'account'],
    'data': [
        'data/terms.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_060_arabic_terms/static/src/terms.js',
        ],
        'point_of_sale._assets_pos': [
            '20_060_arabic_terms/static/src/terms.js',
        ],
    },
    'installable': True,
    'application': False,
}
