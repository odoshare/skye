#!/bin/bash
# usage: imp.sh mod1 mod2 ...  — zip from /home/claude/skye20/mods, import into s20 (Odoo 20), restart
cd /home/claude/skye20/mods || exit 1
for m in "$@"; do rm -f /tmp/$m.zip; zip -qr /tmp/$m.zip $m -x '*/__pycache__/*'; done
bash /home/claude/pgstart.sh >/dev/null
pkill -f "odoo20/src/odoo-bin"; sleep 1
cd /home/claude/odoo20; . venv/bin/activate
MODS=$(printf "'%s'," "$@")
echo "import io
for m in ($MODS):
    try:
        env['ir.module.module'].with_user(2)._import_zipfile(io.BytesIO(open('/tmp/'+m+'.zip','rb').read()), force=True)
        env.cr.commit()
        mod=env['ir.module.module'].search([('name','=',m)]); print('OK', m, mod.state, mod.latest_version)
    except Exception as e:
        env.cr.rollback()
        c = e
        while c.__cause__ or c.__context__:
            c = c.__cause__ or c.__context__
        print('FAIL', m, 'ROOT:', type(c).__name__, str(c)[:900], '| TOP:', str(e)[:500])
" | python src/odoo-bin shell -c odoo.conf -d s20 --no-http 2>&1 | grep -E "^OK|^FAIL|Traceback|Error" | head -60
(python src/odoo-bin -c odoo.conf -d s20 --db-filter=s20 > server.log 2>&1 &); sleep 10
