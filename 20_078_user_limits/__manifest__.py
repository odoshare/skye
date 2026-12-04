# -*- coding: utf-8 -*-
{
    'name': '078 · User Limits',
    'summary': 'Maximum number of users and of light users; administrators are not counted',
    'description': """
Skye User Limits
================
Settings > General Settings > Users (administrators only):

* Maximum number of users (role "User");
* Maximum number of light users (role "Light").

0 = no limit. Administrators are not counted and are never limited.
Creating a user, activating an archived one or changing a user's role is refused on the server
when it would go over the limit. The settings are seen by administrators only.
This module has Python code: the server must be restarted after installing it.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'base_setup'],
    'data': ['views/settings_views.xml', 'views/data.xml'],
    'installable': True,
    'application': False,
}
