#!/usr/bin/env bash
# Backup harian Temuin (dijalankan temuin-backup.timer sebagai user temuin).
#   1. pg_dump database lengkap (bila SUPABASE_DB_URL diisi di env produksi)
#   2. ekspor tabel + akun lewat API dan salinan foto (backup-data.mjs)
# File harian disimpan RETENTION_DAYS hari; salinan foto tidak dihapus.
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/backups/temuin}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
APP_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
STAMP="$(date -u +%Y-%m-%d)"
export BACKUP_DIR
umask 077
mkdir -p "$BACKUP_DIR"

status=0

if [ -n "${SUPABASE_DB_URL:-}" ]; then
  dump="$BACKUP_DIR/db-$STAMP.dump"
  if pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges \
      --schema=public --schema=auth --file="$dump.tmp"; then
    mv "$dump.tmp" "$dump"
    echo "pg_dump: $dump ($(du -h "$dump" | cut -f1))"
  else
    rm -f "$dump.tmp"
    echo "pg_dump GAGAL" >&2
    status=1
  fi
else
  echo "pg_dump dilewati: SUPABASE_DB_URL belum diisi"
fi

if ! (cd "$APP_DIR" && node deploy/oracle/backup-data.mjs); then
  echo "ekspor data GAGAL" >&2
  status=1
fi

find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'db-*.dump' -o -name 'data-*.json.gz' \) \
  -mtime +"$RETENTION_DAYS" -print -delete
echo "total backup: $(du -sh "$BACKUP_DIR" | cut -f1)"
exit $status
