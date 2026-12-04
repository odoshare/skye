# -*- coding: utf-8 -*-
{
    'name': '057 · User Avatar',
    'summary': 'Picture of a man in a suit for users without a photo',
    'description': """
Skye User Avatar
================
* A user without a photo of his own shows the picture of Skye (a man in a suit) in the header instead of Odoo's
  letter on a coloured square; a user with a photo shows his photo

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.2.0',
    'category': 'Skye/Look',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'mail'],
    'data': [],
    'assets': {
        'web.assets_backend': ['20_057_user_avatar/static/src/user_avatar.scss', '20_057_user_avatar/static/src/user_avatar.xml', '20_057_user_avatar/static/src/user_avatar.js'],
        # the point of sale register: the same faceless man for the cashier picture
        'point_of_sale._assets_pos': ['20_057_user_avatar/static/src/pos_avatar.js'],
    },
    'installable': True,
    'application': False,
}
