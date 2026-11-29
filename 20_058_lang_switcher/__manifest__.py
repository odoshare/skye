# -*- coding: utf-8 -*-
{
    'name': '058 · Language Switcher',
    'summary': 'Language menu with flags in the top bar',
    'description': """
Skye Language Switcher
======================
* Flag of the current language + its code in the top bar, after the apps button
* Menu of the active languages (flag, native name); a click changes the user's language and reloads
* Administrators: Add a language / Manage languages
* Flag of each language chosen in Settings > Languages (automatic, a built-in flag, the language image or none)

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
    'data': ['data/fields.xml', 'views/res_lang_views.xml'],
    'assets': {
        'web.assets_backend': ['20_058_lang_switcher/static/src/lang_switcher.scss', '20_058_lang_switcher/static/src/lang_switcher.xml', '20_058_lang_switcher/static/src/lang_switcher.js'],
    },
    'installable': True,
    'application': False,
}
