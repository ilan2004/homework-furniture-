#!/bin/bash
# Usage: add-domain.sh HOST. Adds one nginx site with HTTPS. On failure it removes that site again.
set -euo pipefail
cd "$(dirname "$0")"
HOST=${1:?host name}
[[ $HOST =~ ^[a-z0-9.-]+$ ]] || { echo "bad host name" >&2; exit 1; }
SITE=/etc/nginx/sites-available/$HOST.conf
LINK=/etc/nginx/sites-enabled/$HOST.conf
[ ! -e "$SITE" ] && [ ! -e "$LINK" ] || { echo "$HOST already has a site file" >&2; exit 1; }
nginx -t -q

undo() { rm -f "$LINK" "$SITE"; if nginx -t -q; then systemctl reload nginx; fi; echo "FAILED: site removed again" >&2; }
trap undo ERR

# Step 1: plain HTTP only, for the certificate check. The second server block needs the certificate.
sed "s/__HOST__/$HOST/g" nginx-site.conf | sed '/^server {/{x;s/^/x/;/^xx/{x;Q};x}' > "$SITE"
ln -s "$SITE" "$LINK"
nginx -t -q
systemctl reload nginx
certbot certonly --non-interactive --webroot -w /var/www/html -d "$HOST" --deploy-hook "systemctl reload nginx"

# Step 2: the full site.
sed "s/__HOST__/$HOST/g" nginx-site.conf > "$SITE"
nginx -t -q
systemctl reload nginx
trap - ERR
echo DOMAIN_OK
