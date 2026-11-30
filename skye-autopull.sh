#!/bin/bash
# Skye 20: run by cron every few minutes. If GitHub has a new commit: pull, fix permissions, restart Odoo.
# Nothing happens when there is nothing new (no restart).
# Databases: upgraded here too ONLY when the file /root/.skye_autoupdate_dbs exists (the DEMO server, Wael's decision);
# otherwise that stays the admin's button in each database (Settings > Skye Update > Update the new).
# Client servers: no autopull at all (manual skye-update.sh, when Wael decides).
ADDONS=/opt/docker/sademo20/odoo-data/addons/20.0
LOG=/var/log/skye-autopull.log
CONTAINER=$(cat /root/.skye_container 2>/dev/null)
cd "$ADDONS" || exit 1
# one run at a time (a database update can take longer than the cron interval)
exec 9>/tmp/skye-autopull.lock
flock -n 9 || exit 0
git fetch -q origin main || { echo "$(date '+%F %T') fetch failed" >> "$LOG"; exit 1; }
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] && exit 0
if git pull -q --ff-only origin main; then
    chmod -R a+rX "$ADDONS"
    [ -n "$CONTAINER" ] && docker restart "$CONTAINER" > /dev/null
    echo "$(date '+%F %T') updated to $(git log --oneline -1) - restarted $CONTAINER" >> "$LOG"
    if [ -f /root/.skye_autoupdate_dbs ]; then
        sleep 20   # let Odoo start
        bash "$ADDONS/skye-update-dbs.sh" > /dev/null 2>&1
    fi
else
    echo "$(date '+%F %T') pull failed (local changes in $ADDONS?)" >> "$LOG"
fi
