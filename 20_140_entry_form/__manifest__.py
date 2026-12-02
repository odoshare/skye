# -*- coding: utf-8 -*-
{
    'name': '140 · Journal Entry Form',
    'summary': 'Organized journal entry screen: entry lines always shown, the fields in one row, total debit / credit and the balance at the top',
    'description': """
Journal Entry Form
==================
On manual journal entries (move type "entry"):

* The "Journal Items" tab (the lines of the entry) is shown to every invoicing user: Odoo shows it only with
  "Show full accounting features", so without that setting a journal entry had no lines at all.
* The fields in one row of inset boxes (label above), as the invoices: Entry Date, Journal, Reference.
* At the top, beside the number: Total Debit, Total Credit and the difference, with "Balanced" / "Not balanced".

Invoices and receipts are not changed. Data-only module (no Python): can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', '20_134_invoice_form'],
    'data': [
        'data/fields.xml',
        'views/move_views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_140_entry_form/static/src/entry_form.scss',
        ],
    },
    'installable': True,
    'application': False,
}
