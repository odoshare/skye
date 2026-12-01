# -*- coding: utf-8 -*-
{
    'name': '139 · Stock from Invoices',
    'summary': 'Posting a sales / purchase invoice or return moves the stock of its goods in the warehouse of the invoice',
    'description': """
Skye Stock from Invoices
========================
Posting a sales invoice takes the goods out of the warehouse chosen on the invoice, a purchase invoice brings them
in, a sales return brings them back, a purchase return takes them out (a validated transfer linked to the invoice).
Back to draft / cancelled: the transfers are reversed. Lines coming from a sales / purchase order are skipped.

Not enough stock: posting is refused, unless the user has permission 331 (sales invoice) / 427 (purchase return).

Goods products track their stock by default.

Data-only module.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Rules',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'account', 'stock', 'sale_stock', 'purchase_stock', 'base_automation',
                '20_134_invoice_form', '20_201_invoice_permissions', '20_276_bill_permissions'],
    'data': [
        'data/stock.xml',
        'views/views.xml',
    ],
    'installable': True,
    'application': False,
}
