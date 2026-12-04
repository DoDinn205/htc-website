#!/usr/bin/env bash
# Sao lưu PostgreSQL (định dạng custom của pg_dump), giữ N ngày gần nhất.
# Chạy từ thư mục gốc dự án:  ./infra/backup.sh
# Cron mỗi ngày 02:30:  30 2 * * * cd /opt/htc-website && ./infra/backup.sh >> backups/backup.log 2>&1
set -euo pipefail

cd "$(dirname "$0")/.."
KEEP_DAYS="${KEEP_DAYS:-14}"
COMPOSE=(docker compose -f docker-compose.prod.yml --env-file .env.prod)

mkdir -p backups
file="backups/htc_$(date +%Y%m%d_%H%M%S).dump"

"${COMPOSE[@]}" exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$file.tmp"
mv "$file.tmp" "$file"
find backups -name 'htc_*.dump' -mtime +"$KEEP_DAYS" -delete

echo "$(date -Is) đã sao lưu: $file ($(du -h "$file" | cut -f1))"
