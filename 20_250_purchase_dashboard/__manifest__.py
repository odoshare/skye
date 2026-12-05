# -*- coding: utf-8 -*-
{
    'name': '250 · Purchase Dashboard',
    'summary': 'المشتريات: the screen as in Skye 17 (no Odoo menu bar; list button, Save / Discard, More Actions)',
    'description': """
Purchase Dashboard (250)
========================
The purchase screen as in Skye 17:

* The Odoo menu bar of the app (Invoicing / Sales... and its menus) is hidden on this screen.
* Form: "Purchases List" button first; "Save" and "Discard" instead of "New" while the document is new or changed;
  no gear menu, no breadcrumb, no small save / discard icons.
* "More Actions" menu: Duplicate, the prints of the document.

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.2.10',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'web', 'purchase', 'base_automation'],
    'data': [
        'data/line_name.xml',
        'views/form_views.xml',
        'data/fields.xml',
        'views/order_screen.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_250_purchase_dashboard/static/src/section.js',
            '20_250_purchase_dashboard/static/src/section.xml',
            '20_250_purchase_dashboard/static/src/section.scss',
            '20_250_purchase_dashboard/static/src/no_dashboard.xml',
            '20_250_purchase_dashboard/static/src/order_screen.scss',
        ],
    },
    'installable': True,
    'application': False,
}
