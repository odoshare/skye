# -*- coding: utf-8 -*-
{
    'name': '143 · WhatsApp Send',
    'summary': 'A WhatsApp button on quotations / sales orders and sales invoices / returns',
    'description': """
Skye WhatsApp Send
==================
A green "WhatsApp" button in the header of the quotations / sales orders and of the posted sales invoices and
sales returns. It opens WhatsApp (web or the app) on the customer's number with a ready message: the document,
its number, its total and a link to download its PDF (Odoo's customer link with its access key).

* The number: the customer's mobile, otherwise his phone; a Saudi number starting with 05 becomes 9665...
  Without a number WhatsApp opens and the contact is chosen there.
* WhatsApp cannot attach a file from a link: the PDF is reached by the link in the message.

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'sale', 'account', 'portal'],
    'data': [
        'data/actions.xml',
        'views/buttons.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_143_whatsapp_send/static/src/whatsapp.scss',
        ],
    },
    'installable': True,
    'application': False,
}
