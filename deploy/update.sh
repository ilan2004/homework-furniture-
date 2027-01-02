#!/bin/bash
# Moves an installed server to the image named in compose.yml. Run build-image.sh first.
# Backs up, then upgrades. ERPNext shows a maintenance page for a minute or two.
set -euo pipefail
cd "$(dirname "$0")"
. ./.env
IMAGE=$(sed -n 's/^  image: \(homework-erp:.*\)$/\1/p' compose.yml)
docker image inspect "$IMAGE" >/dev/null 2>&1 || { echo "$IMAGE is not built yet; run ./build-image.sh first" >&2; exit 1; }
docker volume inspect homework-erp_db >/dev/null 2>&1 || { echo "Nothing is installed here; run ./install.sh" >&2; exit 1; }

run() { docker compose run --rm -T backend bench --site "$SITE_NAME" "$@"; }

run backup --with-files
trap 'echo "FAILED. ERPNext may still be in maintenance mode. The backup is in sites/$SITE_NAME/private/backups." >&2' ERR
run set-maintenance-mode on
docker compose up -d
run migrate
run set-maintenance-mode off
trap - ERR
echo UPDATE_OK
