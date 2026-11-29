# -*- coding: utf-8 -*-
{
    'name': '004 · Skye Update',
    'summary': 'One screen to upgrade all the Skye modules (20_*) of this database',
    'description': """
Skye Update
===========
Settings > Skye Update: the Skye modules (20_*) installed in this database, with the installed version and the
version found on the server, and two buttons:

* "Update the new": upgrades the modules whose version on the server is newer than the installed one
* "Update all": upgrades every installed Skye module

The modules keep their names, settings and data: this is Odoo's normal module upgrade. Nothing runs on its own:
an administrator presses the button in each database.

Data-only module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Base',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base'],
    'data': [
        'data/actions.xml',
        'views/update_views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_004_update/static/src/update.scss',
        ],
    },
    'installable': True,
    'application': False,
}
