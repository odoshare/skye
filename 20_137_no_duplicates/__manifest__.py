# -*- coding: utf-8 -*-
{
    'name': '137 · No Duplicate Names',
    'summary': 'Customers / vendors, products and accounts: the same name is refused, a similar one (hamza, spaces...) is asked',
    'description': """
Skye No Duplicate Names
=======================
Customers / vendors (not the contact persons inside them), products and accounts:

* Level 1: the same name, same letters (capitals and outer spaces aside), is refused, archived records too.
* Level 2: the same name but for a hamza, ta marbuta / ha, alef maqsura / ya, diacritics or spaces: a dialog shows the
  names there already: use one of them, continue creating, or go back.

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'web', 'base_automation', 'account', 'product'],
    'data': [
        'data/rules.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_137_no_duplicates/static/src/no_duplicates.js',
            '20_137_no_duplicates/static/src/no_duplicates.xml',
        ],
    },
    'installable': True,
    'application': False,
}
