# -*- coding: utf-8 -*-
{
    'name': '452 · Journal Entry Print',
    'summary': 'Bilingual (Arabic / English) print of journal entries, with the header and footer of the Design module',
    'description': """
Journal Entry Print
===================
Print option "Journal Entry" on journal entries (and on invoices, bills and payments for their accounting entry):
entry number, status, date, journal, reference, partner, currency; the lines (account code and name, partner,
label, debit, credit) with the totals and the amount in words; the notes; signatures (prepared by, reviewed by,
approved by). Header and footer: the "Design" module (Settings > Design) when installed, otherwise the company
layout of Odoo.

Data-only module (no Python): can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.0.2',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', 'base_automation'],
    'data': [
        'report/paperformat.xml',
        'report/report_journal_entry.xml',
        'report/report_actions.xml',
        'data/design_sync.xml',
    ],
    'installable': True,
    'application': False,
}
