# -*- coding: utf-8 -*-
{
    'name': '427 · Product Form',
    'summary': 'Product form: the General Information tab in three cards (type and invoicing, prices and taxes, category and reference)',
    'description': """
Skye Product Form
=================
Tab "General Information" of the product form in three cards with a title; each box in a cell with its label above
and a width that fits what it holds.

Data-only module.
""",
    'version': '20.0.1.1.0',
    'category': 'Skye/Sections',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'product', 'sale', 'purchase', 'stock', '20_426_products_permissions'],
    'data': [
        'views/product_views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_427_product_form/static/src/product_form.scss',
        ],
    },
    'installable': True,
    'application': False,
}
