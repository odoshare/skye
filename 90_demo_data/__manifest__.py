# -*- coding: utf-8 -*-
{
    'name': '90 · Demo Data',
    'summary': 'Demo data for presentations: 20 or more customers, vendors, products, quotations, orders, invoices, returns, vouchers, entries, 3 warehouses',
    'description': """
Demo Data (demo server only)
============================
Added once when the module is installed:

* Storage locations enabled, 3 warehouses (Riyadh, Jeddah, Dammam) with opening stock.
* 22 customers, 22 vendors (Saudi addresses and VAT numbers), 24 storable products in 4 categories, 4 services.
* 22 quotations, 22 sales orders (deliveries done), 26 sales invoices (draft, posted, paid), 20 sales returns.
* 22 purchase orders (receipts done), 23 vendor bills, 20 purchase returns.
* Receipt vouchers and payment vouchers (on invoices and advance payments), 22 journal entries,
  22 internal transfers between the warehouses. Dates spread over the last three months.

Not named 20_*: never installed by "Install all" nor by the demo server update. Do not install on client databases.
Uninstalling the module does not delete the data. Data-only module (no Python).
""",
    'version': '20.0.1.2.0',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'sale_management', 'purchase_stock', 'sale_stock', 'account'],
    'data': [
        'data/demo.xml',
    ],
    'installable': True,
    'application': False,
}
