#!/bin/bash
# Skye 20: fetch the latest modules from GitHub and restart Odoo.
# After it finishes: in each database open Settings > Skye Update (تحديث سكاي) > Update new (تحديث الجديد).
set -e
ADDONS=/opt/docker/sademo20/odoo-data/addons/20.0   # Skye modules folder on the server
CONTAINER=CHANGE_ME                                  # Odoo container name (from: docker ps)

cd "$ADDONS"
git pull --ff-only
chmod -R a+rX "$ADDONS"
docker restart "$CONTAINER"
echo "Done. Now in each database: Settings > تحديث سكاي > تحديث الجديد"
