# -*- coding: utf-8 -*-
{
    'name': '425 · Products Dashboard',
    'summary': 'المنتجات: the screen as in Skye 17 (no Odoo menu bar; list button, Save / Discard)',
    'description': """
Products Dashboard (425)
========================
The product screen as in Skye 17:

* The Odoo menu bar of the app (Invoicing / Sales... and its menus) is hidden on this screen.
* Form: "Products List" button first; "Save" and "Discard" instead of "New" while the document is new or changed;
  no gear menu, no breadcrumb, no small save / discard icons.

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.2',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'web', 'product'],
    'data': [
    ],
    'assets': {
        'web.assets_backend': [
            '20_425_products_dashboard/static/src/section.js',
            '20_425_products_dashboard/static/src/section.xml',
            '20_425_products_dashboard/static/src/section.scss',
        ],
    },
    'installable': True,
    'application': False,
}
