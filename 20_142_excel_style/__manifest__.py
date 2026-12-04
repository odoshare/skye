# -*- coding: utf-8 -*-
{
    'name': '142 · Excel Style',
    'summary': 'Excel exports with a header and a styled table: company, title, date, coloured header row, totals',
    'description': """
Skye Excel Style
================
Every Excel export of the lists (Export > Excel, and Odoo's export window) and of the reports
(Reports > Excel) gets:

* a header: company name, title of the screen / report, print date, number of records and filters;
* the table: header row in Skye navy blue with white bold text, borders, alternate row colours,
  numbers with thousands separators, dates as dd/mm/yyyy;
* a first column «م» (row serial) and a totals row (sum of the amount columns) in the list exports;
* columns sized to their content, the header row frozen, filters on the header row,
  right-to-left sheet for the Arabic interface, printing on one page wide.

Exports "compatible with import" keep Odoo's plain format (to be imported again).
This module has Python code: the server must be restarted after installing it.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'web'],
    'data': [],
    'installable': True,
    'application': False,
}
