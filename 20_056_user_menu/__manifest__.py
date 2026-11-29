# -*- coding: utf-8 -*-
{
    'name': '056 · User Menu',
    'summary': 'User menu: login email, database, Settings and Apps (administrators), Log out',
    'description': """
Skye User Menu
==============
* Menu of the avatar: login email and database name (info rows), then Settings and Apps for system administrators
  (opened with their app menus), then Log out in red
* The other items of Odoo's user menu are removed; only the user name beside the avatar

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
        'web.assets_backend': ['20_056_user_menu/static/src/user_menu.scss', '20_056_user_menu/static/src/user_menu.js'],
    },
    'installable': True,
    'application': False,
}
