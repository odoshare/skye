# -*- coding: utf-8 -*-
{
    'name': '126 · Row Numbers',
    'summary': 'Number of each row of the lists as a coloured badge',
    'description': """
Skye Row Numbers
================
* Number of the row in the page, as a coloured badge (10 colours), in the selection column of the lists
* A plain serial-number column added by another module is hidden

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base'],
    'data': [],
    'assets': {
        'web.assets_backend': ['20_126_row_numbers/static/src/row_numbers.scss'],
    },
    'installable': True,
    'application': False,
}
