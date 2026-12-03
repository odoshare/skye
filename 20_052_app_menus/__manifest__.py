# -*- coding: utf-8 -*-
{
    'name': '052 · App Menus',
    'summary': 'App name and app menus in a row under the coloured line of the tiles, not in the header',
    'description': """
Skye App Menus
==============
* The app menus leave the header and are shown in a row under the coloured line of the tiles, with drop-downs and
  the open section highlighted
* Only in Accounting / Invoicing, Inventory, Settings, Apps and Point of Sale (the other apps: tiles only)
* "Show app menus" per tile in Settings > Interface Shortcuts

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.1.2',
    'category': 'Skye/Look',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_051_tiles'],
    'data': ['views/tile_views.xml'],
    'assets': {
        'web.assets_backend': ['20_052_app_menus/static/src/app_menus.scss', '20_052_app_menus/static/src/app_menus.xml', '20_052_app_menus/static/src/app_menus.js'],
    },
    'installable': True,
    'application': False,
}
