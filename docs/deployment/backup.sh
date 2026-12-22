#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TARGET="${BACKUP_DIR}/propertysphere_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"
echo "[backup] Dumping PostgreSQL database to ${TARGET}..."
pg_dump "${DATABASE_URL}" --no-owner --no-privileges | gzip > "${TARGET}"
echo "[backup] Completed: ${TARGET} ($(du -h "${TARGET}" | cut -f1))"
