# -*- coding: utf-8 -*-
{
    'name': '153 · Sales Discount',
    'summary': 'Sales discounts: on the line (percent or fixed amount) and on the total (percent or fixed amount)',
    'description': """
Skye Sales Discount
===================
Quotations / sales orders and sales invoices:

* Discount on the line: percent or fixed amount (on the line total), switched in the discount cell of the line
* Discount on the total: percent or fixed amount, in the totals table; taken off the total with VAT, without
  changing the invoice (lines, VAT, total). When the invoice is posted, a discount entry (discount allowed / customer
  receivable) is posted and reconciled with it: the customer owes the net. Carried from the quotation to the invoice
* Totals table: amount before discount, line discounts, amount after discount, VAT, total with VAT, discount on
  the total, net due

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.1.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'sale_management', 'account', 'base_automation', '20_134_invoice_form'],
    'data': [
        'data/settings.xml',
        'data/fields.xml',
        'data/automation.xml',
        'views/sale_views.xml',
        'views/move_views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_153_sales_discount/static/src/line_discount.js',
            '20_153_sales_discount/static/src/line_discount.xml',
            '20_153_sales_discount/static/src/sales_discount.scss',
        ],
    },
    'installable': True,
    'application': False,
}
