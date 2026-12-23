#!/usr/bin/env bash
# Encrypted dump of a database, photos included when STORAGE_DRIVER=database.
# Usage: BACKUP_DATABASE_URL=... BACKUP_PASSPHRASE=... deploy/backup.sh [folder]
set -euo pipefail
: "${BACKUP_DATABASE_URL:?set BACKUP_DATABASE_URL (owner role, direct connection)}"
: "${BACKUP_PASSPHRASE:?set BACKUP_PASSPHRASE}"

folder="${1:-$HOME/wanwan-backups}"
mkdir -p "$folder"
chmod 700 "$folder"
file="$folder/wanwan-$(date +%F-%H%M%S).sql.gz.gpg"
trap 'rm -f "$file.part"' EXIT

# Arguments show in the process list, so the password is taken out of the URL and passed by
# environment instead.
pattern='^(postgres(ql)?://[^:/@]+):([^@]*)@(.*)$'
[[ "$BACKUP_DATABASE_URL" =~ $pattern ]] || { echo "URL must be postgresql://user:password@host/db" >&2; exit 1; }
export PGPASSWORD="${BASH_REMATCH[3]}"
url="${BASH_REMATCH[1]}@${BASH_REMATCH[4]}"
# libpq would use a percent-encoded password as it is written.
[[ "$PGPASSWORD" != *%* ]] || { echo "Passwords with % are not supported" >&2; exit 1; }

docker run --rm --network host -e PGPASSWORD postgres:18 \
  pg_dump --no-owner --schema=public --schema=drizzle "$url" |
  gzip |
  gpg --batch --quiet --symmetric --cipher-algo AES256 --passphrase-fd 3 \
    -o "$file.part" 3<<<"$BACKUP_PASSPHRASE"
mv "$file.part" "$file"
echo "$file"
