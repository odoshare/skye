"""Odoo 20: build i18n/ar.po of a data-only module (Odoo 20 loads it on import); no i18n_apply / i18n_selections."""
import os, sys
sys.path.insert(0, '/home/claude/gen')
import build_i18n

def build(module, AR, selections=()):
    path = f'/home/claude/skye20/mods/{module}'
    build_i18n.build(module, path, AR, ('', ''), ('', ''), list(selections))
    for f in ('data/i18n_apply.xml', 'data/i18n_selections.xml'):
        p = os.path.join(path, f)
        if os.path.exists(p):
            os.remove(p)
    d = os.path.join(path, 'data')
    if os.path.isdir(d) and not os.listdir(d):
        os.rmdir(d)
