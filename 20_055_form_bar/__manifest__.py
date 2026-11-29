# -*- coding: utf-8 -*-
{
    'name': '055 · Form Bar',
    'summary': 'Forms on one line: buttons and status of the form in the line of the control panel',
    'description': """
Skye Form Bar
=============
* Screens of 992px and wider: the bar of a form (Confirm, Print, Preview... and Draft / Posted) is shown in the line
  of the control panel, between the record name and the pager, instead of a second line
* When it does not fit there it stays in its own line; not for forms opened in a dialog

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Look',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base'],
    'data': [],
    'assets': {
        'web.assets_backend': ['20_055_form_bar/static/src/form_bar.scss', '20_055_form_bar/static/src/form_bar.js'],
    },
    'installable': True,
    'application': False,
}
