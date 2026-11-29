#!/bin/bash
# start postgres + odoo (s20) with rtlcss if not running
bash /home/claude/pgstart.sh >/dev/null 2>&1
if ! curl -s -o /dev/null localhost:8069/web/login; then
  cd /home/claude/odoo20 && . venv/bin/activate && export PATH=$HOME/.npm-global/bin:$PATH
  (python src/odoo-bin -c odoo.conf -d s20 --db-filter=s20 > server.log 2>&1 &)
  for i in $(seq 1 30); do sleep 1; curl -s -o /dev/null localhost:8069/web/login && break; done
fi
echo up
