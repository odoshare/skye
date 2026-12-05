# -*- coding: utf-8 -*-
{
    'name': '079 · Units of Measure',
    'summary': 'Simple units of measure (one word each), on / off, shared by the settings of the sales and purchases',
    'description': """
Skye Units of Measure
=====================
One settings page, shown as the tab "Units of Measure" in the settings (gear) of Quotations, Sales Invoices,
Purchases and Purchase Invoices: the same data everywhere.

* Switch: units of measure on (the unit column in the lines of the documents) or off (hidden)
* At first only "Units": Odoo's other units are archived once\n* A unit is one word (piece, gram, cm, shipment...): written in the empty box, then "Create"
* Arabic and English name of every unit, editable in the list
* Delete: a unit never used is deleted; a used one is archived (it can be restored)

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'uom', 'product', 'base_automation'],
    'data': [
        'data/model.xml',
        'data/settings_data.xml',
        'data/actions.xml',
        'views/views.xml',
    ],
    'assets': {
        'web.assets_backend': ['20_079_units/static/src/units.scss', '20_079_units/static/src/units.js'],
    },
    'installable': True,
    'application': False,
}
