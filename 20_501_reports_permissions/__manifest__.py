# -*- coding: utf-8 -*-
{
    'name': '501 · Permissions: Reports',
    'summary': 'Permissions tab "Reports": the reports page, each section, each report, Excel / PDF export, margin, own documents only, opening documents',
    'description': 'Numbered permissions 1101-1115 and one permission per report (from 1121) for the reports page (20_500_reports_dashboard).',
    'author': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'category': 'Skye/Reports',
    'version': '20.0.1.8.0',
    'depends': ['20_001_base', '20_002_permissions', '20_500_reports_dashboard'],
    'data': [
        'security/groups.xml',
        'data/section.xml',
        'data/fields.xml',
        'data/catalog.xml',
        'views/users_page.xml',
        'data/menus.xml',
        'data/cleanup.xml',
    ],
    'assets': {
        'web.assets_backend': [
            '20_501_reports_permissions/static/src/report_permissions.js',
            '20_501_reports_permissions/static/src/report_permissions.xml',
        ],
    },
    'installable': True,
    'application': False,
}
