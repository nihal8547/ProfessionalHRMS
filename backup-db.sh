#!/bin/bash
# ==============================================================================
# Qatar HRMS - Automated PostgreSQL Database Backup Script
# ==============================================================================
# Usage: ./backup-db.sh
# Can be run manually or configured via cron (e.g. daily at 2:00 AM AST):
# 0 2 * * * /var/www/hrms-qatar/backup-db.sh >> /var/log/hrms-backup.log 2>&1
# ==============================================================================

set -e

BACKUP_DIR="${BACKUP_DIR:-/var/backups/hrms}"
DB_CONTAINER="hrms-qatar-db"
DB_USER="${POSTGRES_USER:-user}"
DB_NAME="${POSTGRES_DB:-hrms_qatar}"
TIMESTAMP=$(date +"%Y-%m-%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/hrms_backup_${TIMESTAMP}.sql.gz"
RETENTION_DAYS=7

mkdir -p "$BACKUP_DIR"

echo "=========================================="
echo "Starting PostgreSQL backup: $(date)"
echo "Target: ${BACKUP_FILE}"
echo "=========================================="

# Check if database container is running
if ! docker ps --format '{{.Names}}' | grep -q "^${DB_CONTAINER}$"; then
  echo "Error: Container ${DB_CONTAINER} is not running!" >&2
  exit 1
fi

# Execute pg_dump inside container and pipe through gzip
docker exec -t "$DB_CONTAINER" pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_FILE"

# Verify backup was created and is non-empty
if [ -s "$BACKUP_FILE" ]; then
  FILESIZE=$(du -h "$BACKUP_FILE" | cut -f1)
  echo "Backup created successfully! Size: ${FILESIZE}"
else
  echo "Error: Backup file is empty or was not created!" >&2
  rm -f "$BACKUP_FILE"
  exit 1
fi

# Rotate backups older than RETENTION_DAYS
echo "Pruning backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -name "hrms_backup_*.sql.gz" -type f -mtime +"$RETENTION_DAYS" -delete

echo "Backup process completed at $(date)."
