#!/bin/bash
# Skye 20: update the Skye modules in EVERY database of the Odoo container (what "Update the new" + "Install all" of
# Settings > Skye Update do), from the command line. Used by skye-autopull.sh on the DEMO server only (when the file
# /root/.skye_autoupdate_dbs exists). Can also be run by hand: bash skye-update-dbs.sh
# Client servers: never automatic (Wael's decision). Run it by hand there only when Wael decides.
LOG=/var/log/skye-autopull.log
CONTAINER=$(cat /root/.skye_container 2>/dev/null)
[ -z "$CONTAINER" ] && { echo "Save the container name first: echo NAME > /root/.skye_container"; exit 1; }
log() { echo "$(date '+%F %T') $*" | tee -a "$LOG"; }

# connection to PostgreSQL as Odoo itself has it: env of the container (official image: HOST / PORT / USER / PASSWORD)
# or the Odoo config file (ODOO_RC, default /etc/odoo/odoo.conf)
read -r -d '' FINDDB <<'PY'
import os, configparser, psycopg2
rc = os.environ.get('ODOO_RC', '/etc/odoo/odoo.conf')
# no interpolation: a password may contain "%"
cp = configparser.RawConfigParser()
cp.read(rc)
o = dict(cp['options']) if cp.has_section('options') else {}
def val(env, key):
    v = os.environ.get(env) or o.get(key)
    return None if v in (None, '', 'False', 'false') else v
args = {'host': val('HOST', 'db_host'), 'port': val('PORT', 'db_port'), 'user': val('USER', 'db_user'),
        'password': val('PASSWORD', 'db_password')}
# odoo shell reads the config file itself (-c); only the values given by the environment are passed on
env_args = {'host': 'HOST', 'port': 'PORT', 'user': 'USER', 'password': 'PASSWORD'}
print('ARGS -c ' + rc + ''.join(' --db_%s=%s' % (k, os.environ[e]) for k, e in env_args.items() if os.environ.get(e)))
conn = psycopg2.connect(dbname='postgres', **{k: v for k, v in args.items() if v})
cur = conn.cursor()
cur.execute("select datname from pg_database where not datistemplate and datname not in ('postgres') order by 1")
for (name,) in cur.fetchall():
    try:
        c2 = psycopg2.connect(dbname=name, **{k: v for k, v in args.items() if v})
        k2 = c2.cursor()
        k2.execute("select 1 from ir_module_module where name = '20_004_update' and state = 'installed'")
        if k2.fetchone():
            print('DB ' + name)
        c2.close()
    except Exception:
        pass
PY
OUT=$(docker exec -i "$CONTAINER" python3 -c "$FINDDB" 2>&1)
ARGS=$(echo "$OUT" | sed -n 's/^ARGS //p')
DBS=$(echo "$OUT" | sed -n 's/^DB //p')
if [ -z "$DBS" ]; then
    log "update-dbs: no Skye database found ($(echo "$OUT" | tail -1))"
    exit 1
fi

# in each database: install the new 20_* modules, upgrade the 20_* modules whose version changed
read -r -d '' UPDATE <<'PY'
Module = env['ir.module.module'].sudo()
Module.update_list()
new = Module.search([('name', '=like', '20\\_%'), ('state', '=', 'uninstalled')])
if new:
    new.button_immediate_install()
    env.cr.commit()
mods = Module.search([('name', '=like', '20\\_%'), ('state', '=', 'installed')])
todo = mods.filtered(lambda m: (m.installed_version or '') != (m.latest_version or ''))
if todo:
    todo.button_immediate_upgrade()
    env.cr.commit()
print('SKYE_RESULT installed=%s upgraded=%s' % (','.join(new.mapped('name')) or '-', ','.join(todo.mapped('name')) or '-'))
PY
for DB in $DBS; do
    RES=$(echo "$UPDATE" | docker exec -i "$CONTAINER" odoo shell --no-http $ARGS -d "$DB" 2>/tmp/skye-update-$DB.err | grep '^SKYE_RESULT')
    if [ -n "$RES" ]; then
        log "update-dbs: $DB ${RES#SKYE_RESULT }"
    else
        log "update-dbs: $DB FAILED (see /tmp/skye-update-$DB.err)"
    fi
done
