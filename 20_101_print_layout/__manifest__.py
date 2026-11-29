# -*- coding: utf-8 -*-
{
    'name': '101 · Odoo Documents Header from Design',
    'summary': 'All the standard printed documents of Odoo (invoices, payments, deliveries, quotations, orders...) take the header and footer of the Design module',
    'description': """
Odoo Documents Header from Design
=================================
The company layout of Odoo (web.external_layout), used by every standard printed document (invoices,
payment receipts, delivery slips, receipts, quotations, sale and purchase orders...), prints the header and
the footer of the "Design" module (Settings > Design) of the company of the document, with the page numbers.
Companies without a design, or uninstalling this module: Odoo's own layout as before.

Data-only module (no Python): can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Print',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', '20_100_print_design'],
    'data': [
        'report/layout_templates.xml',
    ],
    'installable': True,
    'application': False,
}
