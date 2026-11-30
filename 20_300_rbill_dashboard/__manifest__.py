# -*- coding: utf-8 -*-
{
    'name': '300 · Purchase Return Dashboard',
    'summary': 'مرتجع المشتريات: the screen as in Skye 17 (no Odoo menu bar; list button, Save / Discard, Post, More Actions)',
    'description': """
Purchase Return Dashboard (300)
===============================
The purchase return screen as in Skye 17:

* The Odoo menu bar of the app (Invoicing / Sales... and its menus) is hidden on this screen.
* List: "Upload" reads "Import"; this kind of document only, without a default filter.
* Form: "Purchase Returns List" button first; "Save" and "Discard" instead of "New" while the document is new or changed;
  no gear menu, no breadcrumb, no small save / discard icons.
* "Confirm" reads "Post".
* "More Actions" menu: Duplicate, the prints of the document.

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.6',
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
    ],
    'assets': {
        'web.assets_backend': [
            '20_300_rbill_dashboard/static/src/section.js',
            '20_300_rbill_dashboard/static/src/section.xml',
            '20_300_rbill_dashboard/static/src/section.scss',
        ],
    },
    'installable': True,
    'application': False,
}
