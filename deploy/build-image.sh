#!/bin/bash
# Adds the GST app and the furniture app to the official ERPNext image.
# Runs in a capped container and commits it, because "docker build" ignores the cap.
set -euo pipefail
cd "$(dirname "$0")/.."
BASE=frappe/erpnext:v16.64.0
INDIA_COMPLIANCE=78587ee0c16d20992cbd35cea940ec54abb1da08
OUT=homework-erp:16.64.0-1
NAME=homework-erp-build

if docker container inspect $NAME >/dev/null 2>&1; then echo "$NAME already exists; remove it first" >&2; exit 1; fi
trap 'docker rm -f $NAME >/dev/null 2>&1 || true' EXIT
docker create --name $NAME --cgroup-parent homeworkerp.slice --entrypoint sleep $BASE 3600 >/dev/null
docker cp -q homework_furniture $NAME:/home/frappe/frappe-bench/apps/homework_furniture
docker start $NAME >/dev/null
docker exec -u root $NAME chown -R frappe:frappe apps/homework_furniture
docker exec -i -e INDIA_COMPLIANCE=$INDIA_COMPLIANCE $NAME bash -euo pipefail <<'IN'
cd /home/frappe/frappe-bench
git init -q apps/india_compliance
cd apps/india_compliance
git remote add origin https://github.com/resilient-tech/india-compliance
git fetch -q --depth 1 origin "$INDIA_COMPLIANCE"
git checkout -q FETCH_HEAD
yarn install --frozen-lockfile --silent
cd ../..
if [ -x env/bin/pip ]; then env/bin/pip install -q --no-cache-dir -e apps/india_compliance -e apps/homework_furniture
else uv pip install -q --python env/bin/python -e apps/india_compliance -e apps/homework_furniture; fi
printf 'frappe\nerpnext\nindia_compliance\nhomework_furniture\n' > sites/apps.txt
bench build --production --app india_compliance
bench build --production --app homework_furniture
rm -rf apps/india_compliance/.git
env/bin/python -c "import india_compliance, homework_furniture; print('apps', india_compliance.__version__, homework_furniture.__version__)"
IN
docker commit -c 'ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]' -c 'CMD ["start.sh"]' $NAME $OUT >/dev/null
echo "built $OUT"
