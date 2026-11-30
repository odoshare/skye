# -*- coding: utf-8 -*-
{
    'name': '136 · Bilingual Search',
    'summary': 'Search in Arabic or English everywhere: other translations, the same name in the other alphabet, and the wrong keyboard layout',
    'description': """
Skye Bilingual Search
=====================
Every search of the program (search bars, drop-down lists of customers, products, accounts...) also finds:

* The other translations of the same record: "Chair" finds the product «كرسي» (and the reverse), whatever the language
  of the interface.
* The same name written in the other alphabet (approximate): "Mohammed" finds «محمد», "Al Amal" finds «شركة الأمل».
* Text typed with the wrong keyboard layout: «ؤاشهق» finds "chair", "hgvdhq" finds «الرياض».

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.0.0',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'web', 'account', 'product', 'analytic'],
    'data': [
        'data/fields.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_136_bilingual_search/static/src/bilingual_search.js',
        ],
    },
    'installable': True,
    'application': False,
}
