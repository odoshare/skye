# -*- coding: utf-8 -*-
{
    'name': '327 · Statement of Account',
    'summary': 'Customer / vendor statement of account with date range, exported to PDF or Excel',
    'description': """
Statement of Account
====================
Adds a "Statement of Account" smart button on the customer / vendor form. It opens a window where
the user picks the period and the accounts (customers, vendors or both), then exports:

* PDF: bilingual (Arabic / English) statement with opening balance, movements,
  running balance, totals and closing balance
* Excel (.xlsx): the same statement as a spreadsheet
* Direction follows the user's language (Arabic right-to-left, English left-to-right)
* Settings screen (Accounting > Configuration > Statement Settings): color,
  header / footer images, label and content font scaling

Data-only module (no Python): can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.6.5',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', 'base_automation'],
    'data': [
        'data/settings_model.xml',
        'data/settings_data.xml',
        'views/settings_views.xml',
        'data/cleanup.xml',
        'data/wizard_model.xml',
        'report/report_statement.xml',
        'report/report_actions.xml',
        'data/server_action_xlsx.xml',
        'data/server_action_screen.xml',
        'views/wizard_views.xml',
        'views/partner_views.xml',
        'data/i18n_selections.xml',
        'data/design_sync.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_327_statement_layout/static/src/statement_form.scss',
        ],
    },
    'installable': True,
    'application': False,
}
