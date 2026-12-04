#!/usr/bin/env bash
# Restore a paired database backup in a fresh, network-isolated PostgreSQL container.
# Never connect to, create databases in, or drop databases from the live cluster.
# Usage: restore_drill.sh [repo-path] [backup-dir]
set -Eeuo pipefail

REPO_PATH="${1:-/opt/elitedom}"
BACKUP_DIR="${2:-$(dirname "$REPO_PATH")/elitedom-backups}"
[[ -d "$BACKUP_DIR" ]] || { echo "Backup directory not found" >&2; exit 1; }

# Choose the latest application backup, then require its matching Odoo backup.
shopt -s nullglob
app_backups=("$BACKUP_DIR"/elitedom_*_app.sql.gz)
(( ${#app_backups[@]} > 0 )) || { echo "No application backup found" >&2; exit 1; }
APP_BACKUP="${app_backups[0]}"
for candidate in "${app_backups[@]}"; do
  [[ "$candidate" -nt "$APP_BACKUP" ]] && APP_BACKUP="$candidate"
done
ODOO_BACKUP="${APP_BACKUP%_app.sql.gz}_odoo.sql.gz"
[[ -f "$ODOO_BACKUP" ]] || { echo "Matching Odoo backup missing" >&2; exit 1; }
gzip -t "$APP_BACKUP"
gzip -t "$ODOO_BACKUP"

# No network access or published ports. Trust authentication is confined to
# this disposable container's local socket. Never mount production data.
DRILL_CONTAINER_ID=""
cleanup() {
  if [[ -n "$DRILL_CONTAINER_ID" ]]; then
    docker rm -f -v "$DRILL_CONTAINER_ID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT
DRILL_CONTAINER_ID="$(docker run -d --network none -e POSTGRES_HOST_AUTH_METHOD=trust postgres:15-alpine)"
for attempt in {1..60}; do
  if docker exec "$DRILL_CONTAINER_ID" pg_isready -U postgres -d postgres >/dev/null 2>&1 &&
     docker exec "$DRILL_CONTAINER_ID" sh -c 'test "$(cat /proc/1/comm)" = postgres'; then
    break
  fi
  sleep 1
done
docker exec "$DRILL_CONTAINER_ID" pg_isready -U postgres -d postgres
docker exec "$DRILL_CONTAINER_ID" createdb -U postgres drill_app
docker exec "$DRILL_CONTAINER_ID" createdb -U postgres drill_odoo

restore_db() {
  local backup="$1" database="$2"
  gzip -dc "$backup" | docker exec -i "$DRILL_CONTAINER_ID" \
    psql -X -v ON_ERROR_STOP=1 --single-transaction -U postgres -d "$database" -q
}
restore_db "$APP_BACKUP" drill_app
restore_db "$ODOO_BACKUP" drill_odoo

query() {
  docker exec "$DRILL_CONTAINER_ID" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$1" -At -c "$2"
}
# Checking tables alone does not establish recoverability of commerce records.
APP_REVISION="$(query drill_app 'SELECT version_num FROM alembic_version')"
[[ -n "$APP_REVISION" ]] || { echo "Missing application migration revision" >&2; exit 1; }
APP_ORDERS="$(query drill_app 'SELECT count(*) FROM sale_order')"
APP_PRODUCTS="$(query drill_app 'SELECT count(*) FROM product_template')"
APP_RESERVATIONS="$(query drill_app 'SELECT count(*) FROM elitedom_inventory_reservation')"
ODOO_PARTNERS="$(query drill_odoo 'SELECT count(*) FROM res_partner')"
if [[ -n "${EXPECTED_APP_ORDERS:-}" ]]; then
  [[ "$APP_ORDERS" == "$EXPECTED_APP_ORDERS" ]] || { echo "Order count mismatch" >&2; exit 1; }
fi
if [[ -n "${EXPECTED_APP_PRODUCTS:-}" ]]; then
  [[ "$APP_PRODUCTS" == "$EXPECTED_APP_PRODUCTS" ]] || { echo "Product count mismatch" >&2; exit 1; }
fi
if [[ -n "${EXPECTED_APP_RESERVATIONS:-}" ]]; then
  [[ "$APP_RESERVATIONS" == "$EXPECTED_APP_RESERVATIONS" ]] || { echo "Reservation count mismatch" >&2; exit 1; }
fi
if [[ -n "${EXPECTED_ODOO_PARTNERS:-}" ]]; then
  [[ "$ODOO_PARTNERS" == "$EXPECTED_ODOO_PARTNERS" ]] || { echo "Odoo partner count mismatch" >&2; exit 1; }
fi
printf 'Isolated paired restore passed: revision=%s orders=%s products=%s reservations=%s odoo_partners=%s\n' \
  "$APP_REVISION" "$APP_ORDERS" "$APP_PRODUCTS" "$APP_RESERVATIONS" "$ODOO_PARTNERS"
