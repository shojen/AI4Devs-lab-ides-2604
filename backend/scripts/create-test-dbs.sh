#!/usr/bin/env bash
set -euo pipefail
source <(grep -E '^(DB_|DATABASE_URL)' .env | sed 's/^/export /')

# Detect whether psql is available locally; fall back to docker exec
if command -v psql &>/dev/null; then
  run_psql() {
    PGPASSWORD="$DB_PASSWORD" psql -h localhost -p "$DB_PORT" -U "$DB_USER" "$@"
  }
else
  # Use the running Postgres container (match containers whose image is "postgres")
  CONTAINER=$(docker ps --format '{{.Names}}\t{{.Image}}' | awk -F'\t' '$2 == "postgres" {print $1; exit}')
  if [[ -z "$CONTAINER" ]]; then
    echo "ERROR: psql not found on PATH and no running postgres container detected." >&2
    exit 1
  fi
  run_psql() {
    docker exec -e PGPASSWORD="$DB_PASSWORD" "$CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" "$@"
  }
fi

for DB in "${DB_NAME}_test" "${DB_NAME}_e2e"; do
  run_psql -tc \
    "SELECT 1 FROM pg_database WHERE datname='$DB'" | grep -q 1 || \
  run_psql -c "CREATE DATABASE \"$DB\";"
done

DATABASE_URL="$DATABASE_URL_TEST" npx prisma migrate deploy
DATABASE_URL="$DATABASE_URL_E2E"  npx prisma migrate deploy
