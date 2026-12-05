# -*- coding: utf-8 -*-
{
    'name': '134 · Invoice Form',
    'summary': 'Practical invoice screen: number and totals on one line, the invoice fields in a 4-column grid of inset fields, product and description columns, a wide product list, no "Add a section"',
    'description': """
Invoice Form
============
On customer invoices / credit notes and vendor bills / credit notes:

* Top line: the invoice number with, on the other side, the Total and the Amount Due.
* The fields of the invoice in a grid of 4 columns, label above the field, inset fields:
  Customer (or Vendor, with its address), Invoice Date, Supply Date / Payment Terms, Due Date, Salesperson,
  Reference (customer: reference / PO number; vendor: bill reference).
  The VAT number, the currency and the payment reference are not shown; the journal is in "Other Info".
* Invoice lines: Product and Description columns; "Add a section" removed; the product list opens wide
  enough to show the whole name of each product.

Receipts / payment vouchers (and internal transfers): the same style: number and Amount on one line, the fields
in one flow of inset boxes (label above), messages below.

Data-only module (no Python): can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.0.37',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', 'base_automation'],
    'data': [
        'data/line_name.xml',
        'data/fields.xml',
        'views/move_views.xml',
        'views/payment_views.xml',
        'views/unpaid_red.xml',
        'data/default_date.xml',
        'data/payment_terms.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_134_invoice_form/static/src/invoice_form.scss',
            '20_134_invoice_form/static/src/invoice_more.js',
            '20_134_invoice_form/static/src/invoice_more.xml',
            '20_134_invoice_form/static/src/lines_add.js',
            '20_134_invoice_form/static/src/first_line.js',
            '20_134_invoice_form/static/src/column_group_name.js',
            '20_134_invoice_form/static/src/line_labels.js',
            '20_134_invoice_form/static/src/status_colors.js',
            '20_134_invoice_form/static/src/status_colors.xml',
            '20_134_invoice_form/static/src/status_colors.scss',
            '20_134_invoice_form/static/src/status_steps.js',
            '20_134_invoice_form/static/src/status_steps.xml',
        ],
    },
    'installable': True,
    'application': False,
}
