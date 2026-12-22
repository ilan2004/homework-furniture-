#!/bin/bash
# First install only. Touches this folder, one systemd slice and its own containers.
set -euo pipefail
cd "$(dirname "$0")"
if docker volume inspect homework-erp_db >/dev/null 2>&1; then echo "Already installed; stopping." >&2; exit 1; fi

if [ ! -f .env ]; then
  umask 077
  printf 'SITE_NAME=demo.localhost\nDB_ROOT_PASSWORD=%s\nADMIN_PASSWORD=%s\n' "$(openssl rand -hex 16)" "$(openssl rand -hex 10)" > .env
fi
. ./.env

docker compose up -d --wait db
docker compose up -d redis-cache redis-queue
docker compose run --rm -T -e SITE_NAME="$SITE_NAME" -e DB_ROOT_PASSWORD="$DB_ROOT_PASSWORD" -e ADMIN_PASSWORD="$ADMIN_PASSWORD" backend bash -euo pipefail <<'IN'
printf 'frappe\nerpnext\nindia_compliance\nhomework_furniture\n' > sites/apps.txt
bench set-config -g db_host db
bench set-config -gp db_port 3306
bench set-config -g redis_cache redis://redis-cache:6379
bench set-config -g redis_queue redis://redis-queue:6379
bench set-config -g redis_socketio redis://redis-queue:6379
bench set-config -gp socketio_port 9000
bench set-config -g webserver_host backend
bench set-config -gp webserver_port 8000
bench new-site "$SITE_NAME" --mariadb-user-host-login-scope='%' --db-root-username root \
  --db-root-password "$DB_ROOT_PASSWORD" --admin-password "$ADMIN_PASSWORD" \
  --install-app erpnext --install-app india_compliance --install-app homework_furniture 2>&1 | tr '\r' '\n' | grep -v 'Updating DocTypes'
bench --site "$SITE_NAME" execute homework_furniture.demo.run
bench --site "$SITE_NAME" enable-scheduler
IN
docker compose up -d
echo INSTALL_OK
