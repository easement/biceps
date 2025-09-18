#!/bin/bash

# BICEPS Database Backup Script
# This script is designed to run in a Docker container

set -e

# Configuration
DB_HOST="postgres"
DB_PORT="5432"
DB_NAME="biceps_dev"
DB_USER="postgres"
BACKUP_DIR="/backups"
RETENTION_DAYS=7

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Generate timestamp for backup filename
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
BACKUP_FILE="$BACKUP_DIR/biceps_backup_$TIMESTAMP.sql"

echo "🔄 Starting automated backup at $(date)"

# Create database backup
echo "📦 Creating backup: $BACKUP_FILE"
pg_dump \
  --host="$DB_HOST" \
  --port="$DB_PORT" \
  --username="$DB_USER" \
  --dbname="$DB_NAME" \
  --verbose \
  --clean \
  --if-exists \
  --create \
  --format=plain \
  --file="$BACKUP_FILE"

# Check if backup was successful
if [ $? -eq 0 ]; then
  echo "✅ Backup created successfully: $BACKUP_FILE"
  
  # Get backup file size
  BACKUP_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
  echo "📊 Backup size: $BACKUP_SIZE"
  
  # Log backup metadata
  echo "{\"timestamp\":\"$(date -Iseconds)\",\"file\":\"$(basename $BACKUP_FILE)\",\"size\":\"$BACKUP_SIZE\"}" >> "$BACKUP_DIR/backup_log.json"
  
else
  echo "❌ Backup failed!"
  exit 1
fi

# Clean up old backups
echo "🧹 Cleaning up backups older than $RETENTION_DAYS days"
find "$BACKUP_DIR" -name "biceps_backup_*.sql" -type f -mtime +$RETENTION_DAYS -delete

# Count remaining backups
BACKUP_COUNT=$(find "$BACKUP_DIR" -name "biceps_backup_*.sql" -type f | wc -l)
echo "📋 Total backups retained: $BACKUP_COUNT"

echo "✅ Automated backup completed at $(date)"
