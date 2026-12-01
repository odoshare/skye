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
* Every figure opens its entries / documents
* Accounts page (opened by the "Accounts" tile): a side menu of the accounting sections; journal entries first
  (summary of the month, status tabs, the Odoo list of entries inside the page), the dashboard as "Overview",
  chart of accounts, journals, journal items, taxes, cost centers, currencies, payment terms, settings,
  financial reports (20_500) and the detailed statement (20_327) when installed

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.1.1',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account'],
    'data': ['views/dashboard_views.xml'],
    'assets': {
        'web.assets_backend': ['20_450_accounting_dashboard/static/src/dashboard.scss', '20_450_accounting_dashboard/static/src/dashboard.xml', '20_450_accounting_dashboard/static/src/dashboard.js', '20_450_accounting_dashboard/static/src/accounts_page.scss', '20_450_accounting_dashboard/static/src/accounts_page.xml', '20_450_accounting_dashboard/static/src/accounts_page.js'],
    },
    'installable': True,
    'application': False,
}
