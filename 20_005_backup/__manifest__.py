# -*- coding: utf-8 -*-
{
    'name': '005 · Backup',
    'summary': 'The administrator downloads a full backup of this database (zip with the attachments), no restore',
    'description': """
Skye Backup
===========
* Settings > Backup (and a button in Settings > Skye Update): downloads a full copy of THIS database (data and
  attachments, zip) - the same file as Odoo's database manager, without the master password.
* Settings administrators only. No restore from inside the program (on purpose).

The one Skye module with Python (a small controller): installed from the server addons folder.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Base',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', '20_004_update', 'web'],
    'data': [
        'views/backup_views.xml',
    ],
    'installable': True,
    'application': False,
}
