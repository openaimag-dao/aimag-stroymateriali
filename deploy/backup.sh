#!/bin/sh
# Ежедневная копия базы и файлов своей Supabase. Запуск из cron, например:
#   15 2 * * * /opt/aimag-stroy/deploy/backup.sh >> /var/log/aimag-backup.log 2>&1
# BACKUP_DIR — каталог для копий; затем их стоит синхронизировать в другое место (другой сервер или облако).
set -eu
BACKUP_DIR="${BACKUP_DIR:-/var/backups/aimag-stroy}"
SUPABASE_DIR="${SUPABASE_DIR:-/opt/supabase/docker}"
DAY="$(date +%F)"
mkdir -p "$BACKUP_DIR"
docker exec supabase-db pg_dumpall -U postgres | gzip > "$BACKUP_DIR/db-$DAY.sql.gz"
tar -czf "$BACKUP_DIR/storage-$DAY.tar.gz" -C "$SUPABASE_DIR/volumes" storage
find "$BACKUP_DIR" -type f -mtime +14 -delete
echo "$DAY ok"
