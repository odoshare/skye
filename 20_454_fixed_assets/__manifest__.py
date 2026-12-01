# -*- coding: utf-8 -*-
{
    'name': '454 · Fixed Assets',
    'summary': 'الأصول الثابتة والإهلاك: asset categories with their accounts, assets, monthly depreciation board (straight line / declining balance), automatic depreciation entries, pause, sale or disposal with gain / loss; permissions 923-929',
    'description': """
Fixed Assets (454)
==================
* Asset categories: depreciation method (straight line or declining balance), period in months, declining rate,
  journal, asset / accumulated depreciation / expense / gain / loss accounts.
* Assets: category, cost, salvage value, depreciation before the start (assets bought before the program),
  acquisition and start dates, vendor and purchase invoice.
* Depreciation board: one line a month (end of month); "Start depreciation" computes it and posts the months due;
  a daily job posts the next months (debit depreciation expense, credit accumulated depreciation).
* Pause / resume (the months of the pause are not depreciated), reset to draft (no posted entry).
* Sale or disposal: depreciation up to the date, then one entry (accumulated depreciation, proceeds, cost,
  gain or loss).
* Permissions (tab Accounts): 923 use the fixed assets (ticked for nobody automatically, even the admin: a company
  that does not use the assets sees nothing of them), 924 create / edit, 925 start / pause / reset / board,
  926 post the depreciation, 927 sell / dispose, 928 delete, 929 categories.
* Shown in the accounts page (20_450) and in its dashboard (fixed assets block).

Data-only module (no Python): Apps > Import Module, or the server addons folder.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', '20_002_permissions', 'account', 'base_automation'],
    'data': [
        'data/models.xml',
        'security/groups.xml',
        'security/access.xml',
        'data/catalog.xml',
        'data/actions.xml',
        'data/labels.xml',
        'views/views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_454_fixed_assets/static/src/assets.scss',
        ],
    },
    'installable': True,
    'application': False,
}
