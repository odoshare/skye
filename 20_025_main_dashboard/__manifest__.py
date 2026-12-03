# -*- coding: utf-8 -*-
{
    'name': '025 · Home Dashboard',
    'summary': 'Home page with your business at a glance: quotations, sales and purchase invoices, returns and point of sale',
    'description': """
Home Dashboard
==============
A designed "Home" page that Odoo opens on after login, for the chosen period (today, this month,
this year, all time): a hero section with net sales, net purchases and amounts due, a sales and
purchases chart, collection and payment rings, the sales journey (quotation to invoice), and cards
for posted invoices, invoices sent to ZATCA and invoices not sent to ZATCA. Every figure opens the matching list. Each user sees only what he
has access to. With the odo20 backend theme, a fixed "Home" tile (house icon) is the first tile.

Data-only module (no Python): can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.2.2',
    'category': 'Skye/Home',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'base_setup', 'account'],
    'data': [
        'data/zatca_settings.xml',
        'data/home_settings.xml',
        'views/home_views.xml',
        'data/home_action.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_025_main_dashboard/static/src/home_dashboard.js',
            '20_025_main_dashboard/static/src/home_dashboard.xml',
            '20_025_main_dashboard/static/src/home_dashboard.scss',
        ],
    },
    'installable': True,
    'application': True,
}
