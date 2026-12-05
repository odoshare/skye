# -*- coding: utf-8 -*-
{
    'name': '001 · Base',
    'summary': 'Base of Skye: Tajawal font, official Saudi Riyal symbol in the amounts, Latin digits, shared colours',
    'description': """
Skye Base
=========
* The Tajawal font in the whole program
* The official Saudi Riyal symbol (U+20C1) instead of "SR" / "ر.س" in every amount of the screens
* English (Latin) digits in the dates, also in Arabic
* The colours shared by the other Skye modules (CSS variables --odo20-*)

The other Skye modules (odo20_*) depend on this one. Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.1.0',
    'category': 'Skye/Base',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['web'],
    'data': ['data/bank_print.xml'],
    'assets': {
        'web.assets_backend': [
            '20_001_base/static/src/base.scss',
            '20_001_base/static/src/riyal_symbol.js',
            '20_001_base/static/src/latn_digits.js',
        ],
    },
    'installable': True,
    'application': False,
}
