# -*- coding: utf-8 -*-
{
    'name': '077 · Document Activity Log',
    'summary': 'Activity log under every document: date, time, user, operation',
    'description': """
Skye Document Activity Log
==========================
* Under every saved document with history: table of its operations (date, time, user, operation), newest first
* Read from Odoo's own history: creation, tracked changes (status, amounts...), notes
* PDF button: the whole log of the document as PDF, with the header and footer of the company design

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.1.0',
    'category': 'Skye/Protection',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'mail', '20_100_print_design'],
    'data': [
        'report/paperformat.xml',
        'report/report_activity_log.xml',
        'data/design_sync.xml',
    ],
    'assets': {
        'web.assets_backend': ['20_077_activity_log/static/src/doc_log.scss', '20_077_activity_log/static/src/doc_log.xml', '20_077_activity_log/static/src/doc_log.js'],
    },
    'installable': True,
    'application': False,
}
