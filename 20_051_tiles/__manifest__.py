# -*- coding: utf-8 -*-
{
    'name': '051 · Tiles',
    'summary': 'Coloured shortcut tiles under the header, coloured line of the open tile, background and control panel tinted with its colour',
    'description': """
Skye Tiles
==========
* Coloured shortcut tiles under the white header (Settings > Interface Shortcuts: title, subtitle, icon, colour,
  screen, order, administrators only)
* Coloured line in the colour of the open tile; background behind the tiles, control panel, "New" button and
  totals row in that colour (--odo20-new)
* Other modules can add fixed tiles (registry "odo20_theme_extra_tiles")
* App menus row: 20_052_app_menus

Data-only module: Apps > Import Module.
""",
    'version': '20.0.1.4.4',
    'category': 'Skye/Look',
    'author': 'OdoShare company',
    'maintainer': 'OdoShare company',
    'website': 'https://odoshare.com',
    'support': 'info@odoshare.com',
    'license': 'LGPL-3',
    'depends': ['20_001_base', '20_050_theme', 'base_automation'],
    'data': ['data/tile_model.xml', 'views/tile_views.xml', 'data/default_tiles.xml'],
    'assets': {
        'web.assets_backend': ['20_051_tiles/static/src/tiles.scss', '20_051_tiles/static/src/tiles.xml', '20_051_tiles/static/src/tiles.js'],
    },
    'installable': True,
    'application': False,
}
