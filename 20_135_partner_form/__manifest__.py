# -*- coding: utf-8 -*-
{
    'name': '135 · Customer and Vendor Screen',
    'summary': 'Customers and vendors in the design of the documents: buttons Statement of Account, Quotations, Invoices, Receipt and Payment vouchers (their own documents only), fields as inset boxes, label above',
    'description': """
Customer and Vendor Screen
==========================
* Buttons at the top, in this order: Statement of Account, Quotations, Invoices, Receipt Vouchers, Payment Vouchers,
  each with the number and the list of the documents of this customer / vendor only (its company and its contacts),
  in place of Odoo's buttons (meetings, sales, purchases, on-time rate, invoiced, vendor bills...)
* The fields as on the invoices and quotations: one row of inset boxes in the middle of the page, label above

Data-only module: can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.5.6',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', 'sale', 'base_automation', '20_327_statement_layout'],
    'data': [
        'data/fields.xml',
        'data/kind.xml',
        'data/actions.xml',
        'views/partner_views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_135_partner_form/static/src/partner_form.scss',
            '20_135_partner_form/static/src/partner_kind.js',
            '20_135_partner_form/static/src/bank_row.js',
            '20_135_partner_form/static/src/partner_avatar.js',
            '20_135_partner_form/static/src/copy_placeholder.js',
            '20_135_partner_form/static/src/copy_always.xml',
        ],
    },
    'installable': True,
    'application': False,
}
