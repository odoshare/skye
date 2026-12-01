# -*- coding: utf-8 -*-
{
    'name': '130 · List Dates',
    'summary': 'From date / to date with a calendar in the documents lists',
    'description': """
Skye List Dates
===============
* Sales / purchase invoices and returns, receipts / payment vouchers, quotations (list and kanban):
  "from date -> to date" next to the search bar, on the date of the document
* No date chosen: the first and last dates of the results; a click opens a calendar (no typing)

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.2',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base'],
    'data': [],
    'assets': {
        'web.assets_backend': ['20_130_list_dates/static/src/list_dates.scss', '20_130_list_dates/static/src/list_dates.xml', '20_130_list_dates/static/src/list_dates.js'],
    },
    'installable': True,
    'application': False,
}
