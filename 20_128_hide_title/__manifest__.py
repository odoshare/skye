# -*- coding: utf-8 -*-
{
    'name': '128 · Lists Without Title',
    'summary': 'Screen title and gear hidden on list and card screens',
    'description': """
Skye Lists Without Title
========================
* A list / card screen opened directly: its title and gear are hidden
* A list / card screen opened from another screen: the path stays (to go back), only the gear is hidden
* Forms keep their title and gear

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base'],
    'data': [],
    'assets': {
        'web.assets_backend': ['20_128_hide_title/static/src/hide_title.scss'],
    },
    'installable': True,
    'application': False,
}
