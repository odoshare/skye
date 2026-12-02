# -*- coding: utf-8 -*-
{
    'name': '204 · Sales Invoices Side Menu (trial)',
    'summary': 'WITHDRAWN TRIAL (does nothing, uninstall it). Was: فواتير المبيعات: a page with a side menu (all, drafts, unpaid, overdue, paid, cancelled) and the reports of the sales invoices; uninstall it to go back to the usual screen',
    'description': """
Sales Invoices Side Menu (204) — trial design
=============================================
The "Sales invoice" tile opens a page with a side menu:

* Sales invoices: All (home: the invoices as they are, with a summary of the month), Drafts, Unpaid, Overdue,
  Paid, Cancelled; each one is the Odoo list of the sales invoices (20_200 screen) inside the page, with its count.
  The returns are not there (they have their own tile).
* Reports: the reports of the sales invoices of the reports page (20_500), opened there.

Uninstalling this module brings back the usual screen of the tile (nothing else is changed).

Data-only module: Apps > Import Module, or the server addons folder.
""",
    'version': '20.0.1.1.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', '20_200_invoice_dashboard', '20_500_reports_dashboard'],
    'data': [
        'views/views.xml',
    ],
    # 20.0.1.1.0: trial withdrawn (Wael kept the usual screen): no assets, the tile opens the usual list again.
    # The module stays only so that the servers where it is installed update cleanly; uninstall it there.
    'installable': True,
    'application': False,
}
