# -*- coding: utf-8 -*-
{
    'name': '127 · Columns Menu',
    'summary': 'Column chooser "View" of the lists in the control panel',
    'description': """
Skye Columns Menu
=================
* The column chooser of the lists ("View" / "عرض") in the control panel, after the pager
* Lists inside forms keep their chooser, with the word "View" instead of the icon

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.2',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base'],
    'data': [],
    'assets': {
        'web.assets_backend': ['20_127_columns_menu/static/src/columns_menu.scss', '20_127_columns_menu/static/src/columns_menu.xml', '20_127_columns_menu/static/src/columns_menu.js'],
    },
    'installable': True,
    'application': False,
}
