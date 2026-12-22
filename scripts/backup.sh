#!/usr/bin/env bash
# Encrypted dump of a database, photos included when STORAGE_DRIVER=database.
# Usage: BACKUP_DATABASE_URL=... BACKUP_PASSPHRASE=... scripts/backup.sh [folder]
set -euo pipefail
: "${BACKUP_DATABASE_URL:?set BACKUP_DATABASE_URL (owner role, direct connection)}"
: "${BACKUP_PASSPHRASE:?set BACKUP_PASSPHRASE}"

folder="${1:-$HOME/wanwan-backups}"
mkdir -p "$folder"
chmod 700 "$folder"
file="$folder/wanwan-$(date +%F-%H%M%S).sql.gz.gpg"
trap 'rm -f "$file.part"' EXIT

# The URL goes in by environment, so it does not show in the process list.
docker run --rm --network host -e BACKUP_DATABASE_URL postgres:18 \
  sh -c 'pg_dump --no-owner --schema=public --schema=drizzle "$BACKUP_DATABASE_URL"' |
  gzip |
  gpg --batch --quiet --symmetric --cipher-algo AES256 --passphrase-fd 3 \
    -o "$file.part" 3<<<"$BACKUP_PASSPHRASE"
mv "$file.part" "$file"
echo "$file"
