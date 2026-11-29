# -*- coding: utf-8 -*-
{
    'name': '131 · Document Columns',
    'summary': 'Default columns of the invoices, returns and quotations lists, with the remaining amount',
    'description': """
Skye Document Columns
=====================
* Sales / purchase invoices and returns, quotations: only the useful optional columns, and the default ones shown
  (invoice date, salesperson, untaxed, tax, total, remaining amount, status...)
* Every user starts once from these defaults; later choices are kept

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
        'web.assets_backend': ['20_131_doc_columns/static/src/doc_columns.js'],
    },
    'installable': True,
    'application': False,
}
