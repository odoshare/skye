# -*- coding: utf-8 -*-
{
    'name': '133 · List Filters',
    'summary': 'Filter by / Group by menus with pins in the documents lists',
    'description': """
Skye List Filters
=================
* "Filter by" and "Group by" next to the search bar of the documents lists (invoices, returns, receipts /
  payment vouchers, quotations, customers / vendors), instead of Odoo's filter menu
* A star pins a filter or a group-by to the user's account for the screen (applied when it opens)

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.1.4',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base'],
    'data': [],
    'assets': {
        'web.assets_backend': ['20_133_list_filters/static/src/list_filters.scss', '20_133_list_filters/static/src/list_filters.xml', '20_133_list_filters/static/src/list_filters.js'],
    },
    'installable': True,
    'application': False,
}
