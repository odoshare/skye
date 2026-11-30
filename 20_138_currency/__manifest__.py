# -*- coding: utf-8 -*-
{
    'name': '138 · Currency',
    'summary': 'The currency shown in every document, changed only with the permission of the section (default: no)',
    'description': """
Skye Currency
=============
* The currency is always shown in the header of the quotations / orders, invoices / bills / returns, RFQs / purchase
  orders and vouchers, also with one currency.
* It is read only, unless the user has the permission of the section (from everyone, the admin too; default: no):
  128 quotations / orders (pricelists of other currencies), 328 sales invoices, 228 purchases, 425 vendor bills,
  815 vouchers.
* The Saudi Riyal is shown with its official symbol (U+20C1) by 20_001_base (screens) and the print designs (PDF).

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', '20_134_invoice_form', '20_150_sales_dashboard', '20_250_purchase_dashboard',
                '20_151_sales_permissions', '20_201_invoice_permissions', '20_251_purchase_permissions',
                '20_276_bill_permissions', '20_376_voucher_permissions'],
    'data': [
        'data/flags.xml',
        'views/views.xml',
    ],
    'installable': True,
    'application': False,
}
