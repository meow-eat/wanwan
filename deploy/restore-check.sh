#!/usr/bin/env bash
# Restores a backup into a throwaway Postgres and counts rows, to prove the file can be used.
# Usage: BACKUP_PASSPHRASE=... deploy/restore-check.sh <file> [owner role of the source]
set -euo pipefail
: "${BACKUP_PASSPHRASE:?set BACKUP_PASSPHRASE}"
file="${1:?give the backup file}"
owner="${2:-neondb_owner}"

name="wanwan-restore-check-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$name" -e POSTGRES_PASSWORD=throwaway --tmpfs /var/lib/postgresql postgres:18 >/dev/null
# Over TCP: the setup server that runs first listens on the socket only.
until docker exec "$name" pg_isready -q -h 127.0.0.1 -U postgres; do sleep 1; done

run() { docker exec -i "$name" psql -q -v ON_ERROR_STOP=1 -U postgres "$@"; }
# The dump grants rights to these roles and creates the schema itself.
run -c "create role wanwan_app" -c "drop schema public"
[ "$owner" = postgres ] || run -c "create role \"$owner\""
# Neon's own roles, which its default privileges name.
run -c "create role cloud_admin" -c "create role neon_superuser"
gpg --batch --quiet --decrypt --passphrase-fd 3 "$file" 3<<<"$BACKUP_PASSPHRASE" | gunzip | run >/dev/null
run -At -c "select 'users ' || count(*) from users" -c "select 'events ' || count(*) from events" \
  -c "select 'stored files ' || count(*) from stored_files"
echo "Restore OK"
