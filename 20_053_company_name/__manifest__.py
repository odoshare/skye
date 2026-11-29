# -*- coding: utf-8 -*-
{
    'name': '053 · Company Name',
    'summary': 'Name of the current company in the header',
    'description': """
Skye Company Name
=================
* Name of the current company in the white header, before the user menu

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Look',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base'],
    'data': [],
    'assets': {
        'web.assets_backend': ['20_053_company_name/static/src/company_name.scss', '20_053_company_name/static/src/company_name.xml', '20_053_company_name/static/src/company_name.js'],
    },
    'installable': True,
    'application': False,
}
