# -*- coding: utf-8 -*-
{
    'name': '450 · Accounts Dashboard',
    'summary': 'Accounts dashboard: the whole financial position on one page',
    'description': """
Skye Accounts Dashboard
=======================
* Revenue, expenses, net profit, cash and banks, receivables, payables, net tax due, custody (cards with the
  change from the previous period)
* Sales / purchase invoices and returns of a period (paid / unpaid / drafts), top customers / vendors
* Monthly revenue / expenses / profit and cash movement charts, expenses and assets composition, cash and banks,
  custody, fixed assets and budgets (when installed), journals, latest entries, quick links
* Every figure opens its entries / documents; the "Accounts" tile opens this dashboard

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.2',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account'],
    'data': ['views/dashboard_views.xml'],
    'assets': {
        'web.assets_backend': ['20_450_accounting_dashboard/static/src/dashboard.scss', '20_450_accounting_dashboard/static/src/dashboard.xml', '20_450_accounting_dashboard/static/src/dashboard.js'],
    },
    'installable': True,
    'application': False,
}
