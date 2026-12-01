#!/usr/bin/env bash
set -euo pipefail

# Backup diário do MySQL (VoluntariadPET) com retenção de 7 dias
BACKUP_DIR="${BACKUP_DIR:-/home/ubuntu/backups-voluntariadpet}"
ENV_FILE="${ENV_FILE:-/home/ubuntu/VoluntariadPET/back-end/.env}"
RETENTION_DAYS=7

mkdir -p "$BACKUP_DIR"

if [ -f "$ENV_FILE" ]; then
  # shellcheck disable=SC1090
  source "$ENV_FILE"
fi

TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
OUT_FILE="$BACKUP_DIR/voluntariadpet_${TIMESTAMP}.sql.gz"

docker exec voluntariadpet-mysql \
  mysqldump -u root -p"${MYSQL_ROOT_PASSWORD}" --single-transaction --routines --triggers "${MYSQL_DATABASE:-voluntariadpet_db}" \
  | gzip > "$OUT_FILE"

find "$BACKUP_DIR" -type f -name "voluntariadpet_*.sql.gz" -mtime +"$RETENTION_DAYS" -delete

echo "[OK] Backup salvo em: $OUT_FILE"
