#!/bin/bash
# usage: impall.sh DB MODSDIR [mod ...]  — import modules (all of MODSDIR in dependency order if none given) into DB
DB=$1; DIR=$2; shift 2
cd /home/claude/odoo20; . venv/bin/activate
pkill -f "odoo20/src/odoo-bin"; sleep 1
python3 - "$DIR" "$@" > /tmp/impall_order.txt <<'PY'
import ast,os,sys
d=sys.argv[1]; mods=sys.argv[2:] or sorted(m for m in os.listdir(d) if os.path.isfile(os.path.join(d,m,'__manifest__.py')))
deps={m:[x for x in ast.literal_eval(open(os.path.join(d,m,'__manifest__.py')).read())['depends'] if x in mods] for m in mods}
out=[];seen=set()
def v(m):
    if m in seen: return
    seen.add(m)
    for x in deps[m]: v(x)
    out.append(m)
for m in mods: v(m)
print(' '.join(out))
PY
ORDER=$(cat /tmp/impall_order.txt)
rm -rf /tmp/impzips; mkdir -p /tmp/impzips
for m in $ORDER; do (cd $DIR && zip -qr /tmp/impzips/$m.zip $m -x '*/__pycache__/*'); done
MODS=$(printf "'%s'," $ORDER)
echo "import io
for m in ($MODS):
    try:
        env['ir.module.module'].with_user(2)._import_zipfile(io.BytesIO(open('/tmp/impzips/'+m+'.zip','rb').read()), force=True)
        env.cr.commit()
        mod=env['ir.module.module'].search([('name','=',m)]); print('OK', m, mod.state, mod.latest_version)
    except Exception as e:
        env.cr.rollback()
        c = e
        while c.__cause__ or c.__context__:
            c = c.__cause__ or c.__context__
        print('FAIL', m, 'ROOT:', type(c).__name__, str(c)[:700])
" | python src/odoo-bin shell -c odoo.conf -d $DB --no-http 2>&1 | grep -E "^OK|^FAIL" 
