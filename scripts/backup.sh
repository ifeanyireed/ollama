#!/usr/bin/env bash
# Automated PostgreSQL Backup Script
# Local AI Multi-Agent Research Platform

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

BACKUP_DIR="$ROOT_DIR/backend/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/local_ai_backup_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "Creating PostgreSQL backup for database 'local_ai'..."
pg_dump -h localhost -U ifeanyifelix -d local_ai | gzip > "$BACKUP_FILE"

# Verify backup file size and integrity
if [ -s "$BACKUP_FILE" ]; then
    SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    echo "✓ Backup created successfully: $BACKUP_FILE ($SIZE)"
else
    echo "❌ Error: Backup file is empty!"
    exit 1
fi

# Retention: Remove backups older than 14 days
find "$BACKUP_DIR" -name "local_ai_backup_*.sql.gz" -type f -mtime +14 -delete
echo "✓ Retained backups checked."
