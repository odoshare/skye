# -*- coding: utf-8 -*-
{
    'name': '200 · Invoice Dashboard',
    'summary': 'فاتورة المبيعات: the screen as in Skye 17 (no Odoo menu bar; list button, Save / Discard, Post, More Actions)',
    'description': """
Invoice Dashboard (200)
=======================
The sales invoice screen as in Skye 17:

* The Odoo menu bar of the app (Invoicing / Sales... and its menus) is hidden on this screen.
* List: "Upload" reads "Import"; this kind of document only, without a default filter.
* Form: "Invoices List" button first; "Save" and "Discard" instead of "New" while the document is new or changed;
  no gear menu, no breadcrumb, no small save / discard icons.
* "Confirm" reads "Post".
* "More Actions" menu: Preview, Duplicate, the prints of the document.

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.2.12',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'web', 'account'],
    'data': [
        'data/action.xml',
        'views/form_views.xml',
        'data/returned.xml',
        'views/return_buttons.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_200_invoice_dashboard/static/src/section.js',
            '20_200_invoice_dashboard/static/src/section.xml',
            '20_200_invoice_dashboard/static/src/section.scss',
            '20_200_invoice_dashboard/static/src/return_buttons.scss',
        ],
    },
    'installable': True,
    'application': False,
}
