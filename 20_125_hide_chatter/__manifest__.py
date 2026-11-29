# -*- coding: utf-8 -*-
{
    'name': '125 · Hide Chatter',
    'summary': 'Chatter hidden on every form, the form takes the whole width',
    'description': """
Skye Hide Chatter
=================
* Send message / Log note / Activities, messages, followers and attachments hidden on every form
* Odoo keeps recording the history (shown under the documents by 20_077_activity_log)

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'mail'],
    'data': [],
    'assets': {
        'web.assets_backend': ['20_125_hide_chatter/static/src/hide_chatter.scss'],
    },
    'installable': True,
    'application': False,
}
