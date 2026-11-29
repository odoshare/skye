# -*- coding: utf-8 -*-
{
    'name': '054 · Footer',
    'summary': 'Footer of the program: website and contact of the company, in the colour of the open tile',
    'description': """
Skye Footer
===========
* Footer under the screens: "Managed by <website>", phone (inside Saudi Arabia) and e-mail, in the user's language
* Tinted with the colour of the open tile (20_051_tiles), Skye blue otherwise
* Settings > General Settings > Program footer: website, phone and e-mail per company (empty = hidden)

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.1',
    'category': 'Skye/Look',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'base_setup'],
    'data': ['data/footer_settings.xml'],
    'assets': {
        'web.assets_backend': ['20_054_footer/static/src/footer.scss', '20_054_footer/static/src/footer.xml', '20_054_footer/static/src/footer.js'],
    },
    'installable': True,
    'application': False,
}
