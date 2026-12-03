# -*- coding: utf-8 -*-
{
    'name': '179 · Point of Sale: Register Reports',
    'summary': 'Button "Reports" in the menu of the register: simple reports of this point of sale, printed as receipts',
    'description': """
Point of Sale: Register Reports
===============================
A button "Reports" in the menu (☰) of the register opens a window with:

* the period: the open session (default), today, or from a date to a date;
* five reports of THIS point of sale only, printed as receipts on the register printer (not A4):

  - Comprehensive report: opening cash, sales, returns, discounts, net, tax, each payment method
    (cash / bank / customer account), cash in / out, expected cash in the drawer, number of orders.
  - Product sales: quantity and amount of each product.
  - Sales by category.
  - Returns: every return order and its amount.
  - Sales by cashier.

The reports show what the user may see (the permissions of 20_176 apply on the server).

Data-only module (no Python).
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'point_of_sale'],
    'data': [],
    'assets': {
        'point_of_sale._assets_pos': [
            '20_179_pos_reports/static/src/pos_reports.js',
            '20_179_pos_reports/static/src/pos_reports.xml',
            '20_179_pos_reports/static/src/pos_reports.scss',
        ],
    },
    'installable': True,
    'application': False,
}
