# -*- coding: utf-8 -*-
{
    'name': '129 · Global Rules',
    'summary': 'Rules for the whole program: no "Add a section" / "Catalog", the Product / Description titles add a line, a big Save button, no sending by e-mail, no attaching files',
    'description': """
Skye Global Rules
=================
For every screen of the program (also apps installed later):

* Document lines: no "Add a section" and no "Catalog" button.
* Document lines: a click on the title of the Product or Description column adds a new line at once.
* Save: a big button with the word "Save" (instead of the small cloud icon).
* No button to send by e-mail (invoices, quotations, purchase orders, receipts, user invitations...).
* No attaching files anywhere: documents (attachment fields) and chat / messages (attach button, paste, drop).

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.4.10',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'web', 'mail'],
    'data': [
        'data/date_format.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_129_global_rules/static/src/lines.js',
            '20_129_global_rules/static/src/save_button.js',
            '20_129_global_rules/static/src/save_button.xml',
            '20_129_global_rules/static/src/no_attach.js',
            '20_129_global_rules/static/src/empty_docs.js',
            '20_129_global_rules/static/src/empty_docs.xml',
            '20_129_global_rules/static/src/no_autofill.js',
            '20_129_global_rules/static/src/invalid_fields.js',
            '20_129_global_rules/static/src/numeric_dates.js',
            '20_129_global_rules/static/src/global_rules.scss',
        ],
    },
    'installable': True,
    'application': False,
}
