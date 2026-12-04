# -*- coding: utf-8 -*-
{
    'name': '225 · Sales Return Dashboard',
    'summary': 'مرتجع المبيعات: the screen as in Skye 17 (no Odoo menu bar; list button, Save / Discard, Post, More Actions)',
    'description': """
Sales Return Dashboard (225)
============================
The sales return screen as in Skye 17:

* The Odoo menu bar of the app (Invoicing / Sales... and its menus) is hidden on this screen.
* List: "Upload" reads "Import"; this kind of document only, without a default filter.
* Form: "Sales Returns List" button first; "Save" and "Discard" instead of "New" while the document is new or changed;
  no gear menu, no breadcrumb, no small save / discard icons.
* "Confirm" reads "Post".
* "More Actions" menu: Preview, Duplicate, the prints of the document.

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.8',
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
            '20_225_rinvoice_dashboard/static/src/section.js',
            '20_225_rinvoice_dashboard/static/src/section.xml',
            '20_225_rinvoice_dashboard/static/src/section.scss',
        ],
    },
    'installable': True,
    'application': False,
}
