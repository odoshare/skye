# -*- coding: utf-8 -*-
{
    'name': '475 · Inventory Dashboard',
    'summary': 'المخزون: an inventory page with a side menu (items with quantities per warehouse, warehouses, categories, receipts, deliveries, transfers, counts, scrap, replenishment, reports)',
    'description': """
Inventory Dashboard (475)
=========================
The "Inventory" page of the program, opened by the "Inventory" tile (in place of Odoo's Inventory Overview):

* A side menu with the inventory sections, each one the Odoo screen of that function shown inside the page:
  items, warehouses, categories; receipts, deliveries, internal transfers, physical inventory (counts and
  adjustments), scrap, replenishment (and manufacturing / bills of materials when MRP is installed); reports
  (stock levels, stock by location, moves history); inventory settings for administrators.
* Items: summary (stock value, items, below minimum, out of stock, counts not applied), status tabs
  (all, in stock, low, out of stock, archived), search, quantity per warehouse, average cost, value, status;
  select items to archive / restore them.
* Warehouse form: name, short name, company and address on one row.

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.1.4',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'stock_account'],
    'data': [
        'views/inventory_views.xml',
        'views/warehouse_form.xml',
        'views/picking_form.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_475_inventory_dashboard/static/src/inventory.js',
            '20_475_inventory_dashboard/static/src/inventory.xml',
            '20_475_inventory_dashboard/static/src/inventory.scss',
        ],
    },
    'installable': True,
    'application': False,
}
