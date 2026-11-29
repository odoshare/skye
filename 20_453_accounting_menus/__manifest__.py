# -*- coding: utf-8 -*-
{
    'name': '453 · Accounting Menus',
    'summary': 'Accounting app menus: Invoices (sales / purchase invoices and returns), Customers and Vendors menus hidden',
    'description': """
Skye Accounting Menus
=====================
* "Invoices" menu after the dashboard: Sales invoices, Sales return, Purchase invoice, Purchase return
* Odoo's "Customers" and "Vendors" menus of the app hidden (they have their own tiles)

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account'],
    'data': ['views/menus.xml'],
    'installable': True,
    'application': False,
}
