# -*- coding: utf-8 -*-
{
    'name': '100 · Design',
    'summary': 'Central header and footer of the printed documents: images or formatted text (Arabic / English names, details)',
    'description': """
Design - header and footer of the printed documents
===================================================
One place per company for the header and the footer of the printed documents (invoices, quotations,
statements, ...):

* Header image and footer image, with height, alignment and left / right shift.
* Text header: company name in Arabic and in English, a details box (activity, phones, VAT, ...),
  company logo, font, sizes, colours, layout and left / right shift.
* Text footer: free text with size, alignment, shift and a coloured line.
* Live preview in the form and a PDF preview.
* Ready-made report templates (20_100_print_design.header / .footer) that the print modules can use.

Data-only module (no Python): can be uploaded via Apps > Import Module.
""",
    'version': '20.0.1.0.3',
    'category': 'Skye/Print',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'base_automation'],
    'data': [
        'data/design_model.xml',
        'report/design_templates.xml',
        'data/design_preview.xml',
        'report/design_report.xml',
        'data/design_data.xml',
        'views/design_views.xml',
        'data/design_paperformat.xml',
        'data/i18n_selections.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_100_print_design/static/src/design_fonts.scss',
        ],
    },
    'installable': True,
    'application': False,
}
