#!/bin/bash
# Skye 20: fetch the latest modules from GitHub and restart Odoo.
# After it finishes: in each database open Settings > Skye Update (تحديث سكاي) > Update new (تحديث الجديد).
set -e
ADDONS=/opt/docker/sademo20/odoo-data/addons/20.0   # Skye modules folder on the server
CONTAINER=$(cat /root/.skye_container 2>/dev/null)   # Odoo container name, saved once in /root/.skye_container
[ -z "$CONTAINER" ] && { echo "Save the container name first: echo NAME > /root/.skye_container"; exit 1; }

cd "$ADDONS"
git pull --ff-only
chmod -R a+rX "$ADDONS"
docker restart "$CONTAINER"
echo "Done. Now in each database: Settings > Skye Update > Update the new"
