# -*- coding: utf-8 -*-
{
    'name': '500 · Reports',
    'summary': 'Reports page: VAT by quarter, the ZATCA VAT return, and reports of sales, purchases, invoices, finance (statements, aged balances, payments, collections), inventory and accounting (P&L, balance sheet, trial balance, ledgers)',
    'description': """
Reports
=======
The "Reports" page of the program (opened by the "Reports" tile of the odo20 backend theme,
and by Invoicing / Accounting > Reporting > Quarterly VAT Returns), full width.

Home: VAT by quarter (current quarter, previous quarter to file in yellow, four quarters before).

Section buttons, each with its reports (filters by period, partner, product, grouping,
comparison with the previous period, expandable rows, totals, PDF and Excel export):

* VAT: sales invoices, sales returns, purchase invoices, purchase returns, VAT return (lines 1-16);
* Sales: quotations, sales orders, orders to invoice / deliver, sales by customer, product, category,
  salesperson and month (needs Sales);
* Purchases: requests for quotation, purchase orders, orders to bill / receive, purchases by vendor,
  product, category and month (needs Purchase);
* Sales invoices and purchase invoices: invoice reports, returns, unpaid, overdue, aged balances, analyses;
* Financial reports: customer / vendor statements, receipts, payments, collections by salesperson,
  aged receivables / payables, customer / vendor balances;
* Inventory: stock on hand, by location, valuation, product movement, moves, receipts, deliveries,
  internal transfers, negative stock (needs Inventory);
* Accounting: profit and loss, balance sheet, trial balance, general ledger, cash and bank book,
  partner ledger, journal audit, accounts analysis.

Data-only module (no Python): can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.11.2',
    'category': 'Skye/Reports',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account'],
    'data': [
        'data/export_model.xml',
        'report/export_report.xml',
        'views/reports_views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_500_reports_dashboard/static/src/report_defs.js',
            '20_500_reports_dashboard/static/src/report_view.js',
            '20_500_reports_dashboard/static/src/reports.js',
            '20_500_reports_dashboard/static/src/reports.xml',
            '20_500_reports_dashboard/static/src/reports.scss',
        ],
    },
    'installable': True,
    'application': False,
}
