# -*- coding: utf-8 -*-
{
    'name': '150 · Sales Dashboard',
    'summary': 'عروض الأسعار: the screen as in Skye 17 (no Odoo menu bar; list button, Save / Discard, More Actions)',
    'description': """
Sales Dashboard (150)
=====================
The quotation screen as in Skye 17:

* The Odoo menu bar of the app (Invoicing / Sales... and its menus) is hidden on this screen.
* Form: "Quotations List" button first; "Save" and "Discard" instead of "New" while the document is new or changed;
  no gear menu, no breadcrumb, no small save / discard icons.
* "More Actions" menu: Duplicate, the prints of the document.

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.3.16',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'web', 'sale', 'sale_management', 'base_automation'],
    'data': [
        'data/line_name.xml',
        'views/form_views.xml',
        'data/discount_group.xml',
        'data/partner_ref.xml',
        'views/order_screen.xml',
        'data/no_sent.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_150_sales_dashboard/static/src/section.js',
            '20_150_sales_dashboard/static/src/section.xml',
            '20_150_sales_dashboard/static/src/section.scss',
            '20_150_sales_dashboard/static/src/new_direct.js',
            '20_150_sales_dashboard/static/src/order_screen.scss',
            '20_150_sales_dashboard/static/src/line_columns.js',
            '20_150_sales_dashboard/static/src/no_dashboard.xml',
            '20_150_sales_dashboard/static/src/no_video.xml',
        ],
    },
    'installable': True,
    'application': False,
}
