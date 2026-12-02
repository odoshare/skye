# -*- coding: utf-8 -*-
{
    'name': '050 · Theme',
    'summary': 'General look of Skye: white header, Skye blue instead of Odoo purple, buttons, lists, forms, pager, search bar, scroll bars, 100 records per page',
    'description': """
Skye Theme
==========
* White top header, Skye blue (#1971C2) instead of Odoo purple / teal everywhere (also the pictures: empty screens, OdooBot)
* Buttons, control panel, lists (totals row), badges, forms and cards, view switcher (list / cards), pager,
  search bar on one line, scroll bars
* 100 records per page in every list (also screens of apps installed later)
* Page scrolling with the keyboard
* Fields in every form as on the documents: an inset box (grey ground, rounded, inner shadow), label above it

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.3.10',
    'category': 'Skye/Look',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'base_automation'],
    'data': [
        'data/page_limit.xml',
        'data/odoo_colors.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_050_theme/static/src/odoo_colors_auto.css',
            '20_050_theme/static/src/theme.scss',
            '20_050_theme/static/src/odoo_colors.scss',
            '20_050_theme/static/src/keyboard_scroll.js',
            '20_050_theme/static/src/list_totals.js',
        ],
    },
    'installable': True,
    'application': False,
}
