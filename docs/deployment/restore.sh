#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 <path-to-backup.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"
echo "[restore] Restoring ${BACKUP_FILE} into DATABASE_URL..."
gunzip -c "${BACKUP_FILE}" | psql "${DATABASE_URL}"
echo "[restore] Database restore complete. Run 'npx prisma migrate status' to verify schema."
