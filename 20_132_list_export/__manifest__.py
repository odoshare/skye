# -*- coding: utf-8 -*-
{
    'name': '132 · List Export',
    'summary': 'Export menu of the lists: PDF, Excel and CSV exactly as the list',
    'description': """
Skye List Export
================
* "Export" menu in the control panel of every list: PDF, Excel, CSV
* Exactly as the list: the columns shown, in order, with their titles; the selected records or all the results
* PDF: table with the values formatted like the list, totals of the summed columns, Tajawal, right to left in
  Arabic, landscape above 7 columns, header / footer of the Skye design module when installed

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.1.1',
    'category': 'Skye/Others',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base'],
    'data': ['data/export_model.xml', 'report/export_report.xml'],
    'assets': {
        'web.assets_backend': ['20_132_list_export/static/src/list_export.scss', '20_132_list_export/static/src/list_export.xml', '20_132_list_export/static/src/list_export.js'],
    },
    'installable': True,
    'application': False,
}
