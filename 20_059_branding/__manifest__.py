# -*- coding: utf-8 -*-
{
    'name': '059 · Branding',
    'summary': 'Replaces the default identity with Skye: browser icon and title, login page, mobile icon, '
               '"Powered by", e-mail footers, error titles and the system bot',
    'description': """
Skye Branding
=============
Replaces the default identity everywhere it is visible to users:
browser tab icon and title, login page (Skye logo, "Powered by Skye"), mobile / home screen icon,
"Powered by" in the portal and in e-mail footers, error and dialog titles, the "About" block in
Settings, and the name and picture of the system bot.

One small controller (the language switch of the login page): install it from the server addons folder.
""",
    'version': '20.0.1.6.6',
    'category': 'Skye/Look',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', 'mail', 'portal', 'base_setup'],
    'data': [
        'views/web_templates.xml',
        'views/mail_templates.xml',
        'views/settings_views.xml',
        'data/branding_data.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_059_branding/static/src/branding.js',
            '20_059_branding/static/src/app_link.js',
            '20_059_branding/static/src/app_link.xml',
            '20_059_branding/static/src/app_link.scss',
            '20_059_branding/static/src/header_logo.xml',
            '20_059_branding/static/src/header_logo.scss',
        ],
        # the point of sale register: Skye logo on the loading screen
        'point_of_sale._assets_pos': [
            '20_059_branding/static/src/pos/pos_loader.xml',
            '20_059_branding/static/src/pos/pos_loader.scss',
        ],
        'web.assets_frontend': [
            '20_059_branding/static/src/login.scss',
        ],
    },
    'installable': True,
    'application': False,
}
