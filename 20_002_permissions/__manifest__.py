# -*- coding: utf-8 -*-
{
    'name': '002 · Custom Permissions',
    'summary': 'Numbered per-user permissions (general / custom) for sales, invoices, bills, payments, contacts and products',
    'description': """
Custom Permissions
==================
Numbered permission catalog (general / custom, hideable from "Access Rights" users) and a
"الصلاحيات" tab on the user form with one sub-tab per section: general permissions at the top,
custom permissions below. Buttons and fields are hidden or locked, and server-side automation
rules refuse any operation that is not allowed (the message shows the permission number).

Data-only module (no Python): can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.5.0',
    'category': 'Skye/Base',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'base_automation'],
    'data': [
        'data/perm_models.xml',
        'security/access.xml',
        'data/sync_groups.xml',
        'data/catalog.xml',
        'security/groups_general.xml',
        'data/general_catalog.xml',
        'data/guard_rules.xml',
        'views/res_users_views.xml',
        'views/perm_views.xml',
        'views/identity_check.xml',
        'views/general_page.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_002_permissions/static/src/perm_toggle.js',
        ],
    },
    'installable': True,
    'application': False,
}
