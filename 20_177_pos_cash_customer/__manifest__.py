# -*- coding: utf-8 -*-
{
    'name': '177 · Point of Sale: Cash Customer',
    'summary': 'Every new order of the point of sale starts with the customer "Cash Customer": no need to choose a customer',
    'description': """
Point of Sale: Cash Customer
============================
* A customer "عميل نقدي" (Cash Customer) is created, marked as the cash customer of the point of sale.
* Every new order of the register (when the session is opened and after each paid order) starts with this
  customer; the cashier can still change it for a known customer.
* Another customer can be made the cash customer: tick "Cash customer of the point of sale" on its form
  (tab Sales & Purchase); the first one found is used.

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
    'data': [
        'data/cash_customer.xml',
    ],
    'assets': {
        'point_of_sale._assets_pos': [
            '20_177_pos_cash_customer/static/src/cash_customer.js',
        ],
    },
    'installable': True,
    'application': False,
}
