# -*- coding: utf-8 -*-
{
    'name': '075 · Admin Access',
    'summary': 'Hidden support administrators (info / odoo / help @saudiodoo.com), administrators hidden from the other users, '
               'apps menu for administrators only',
    'description': 'The three support accounts see each other and everyone; nobody else (other administrators included) '
                   'sees them. Administrators are hidden from all the other users. The apps menu (top bar) is shown to '
                   'administrators only.',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Skye/Protection',
    'version': '20.0.1.0.2',
    'depends': ['20_001_base'],
    'data': [
        'security/access.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_075_admin_access/static/src/hidden_users.js',
            '20_075_admin_access/static/src/apps_menu.js',
            '20_075_admin_access/static/src/apps_menu.xml',
        ],
    },
    'installable': True,
    'application': False,
}
