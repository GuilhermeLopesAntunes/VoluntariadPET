#!/usr/bin/env bash
set -euo pipefail

# Backup diário multi-tenant do MySQL (VoluntariadPET) com retenção de 7 dias
BACKUP_DIR="${BACKUP_DIR:-/home/ubuntu/backups-voluntariadpet}"
ENV_FILE="${ENV_FILE:-/home/ubuntu/VoluntariadPET/back-end/.env}"
RETENTION_DAYS=7

mkdir -p "$BACKUP_DIR"

if [ -f "$ENV_FILE" ]; then
  # shellcheck disable=SC1090
  source "$ENV_FILE"
fi

TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
OUT_FILE="$BACKUP_DIR/voluntariadpet_all_${TIMESTAMP}.sql.gz"

# Descobre automaticamente todos os bancos de ONGs (exclui schemas internos do MySQL)
USER_DBS=$(docker exec voluntariadpet-mysql \
  mysql -N -u root -p"${MYSQL_ROOT_PASSWORD}" \
  -e "SHOW DATABASES;" \
  | grep -Ev '^(information_schema|performance_schema|mysql|sys)$' \
  | tr '\n' ' ')

if [ -z "${USER_DBS// }" ]; then
  USER_DBS="${MYSQL_DATABASE:-voluntariadpet_db}"
fi

# shellcheck disable=SC2086
docker exec voluntariadpet-mysql \
  mysqldump -u root -p"${MYSQL_ROOT_PASSWORD}" --single-transaction --routines --triggers --databases $USER_DBS \
  | gzip > "$OUT_FILE"

find "$BACKUP_DIR" -type f -name "voluntariadpet_*.sql.gz" -mtime +"$RETENTION_DAYS" -delete

echo "[OK] Backup multi-tenant ($USER_DBS) salvo em: $OUT_FILE"
