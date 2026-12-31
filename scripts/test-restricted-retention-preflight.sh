#!/usr/bin/env bash
# Requires PostgreSQL 15+ server/client binaries on PATH. Never connects to an
# existing server. Run as an unprivileged OS user.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
cleanup() {
  pg_ctl -D "$tmp/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf -- "$tmp"
}
trap cleanup EXIT
unset PGHOST PGHOSTADDR PGPORT PGUSER PGDATABASE PGPASSWORD PGSERVICE PGSERVICEFILE PGOPTIONS
initdb -D "$tmp/data" -A trust -U fixture_admin >/dev/null
pg_ctl -D "$tmp/data" -l "$tmp/server.log" -o "-c listen_addresses='' -c unix_socket_directories='$tmp'" -w start >/dev/null
export PGHOST="$tmp" PGUSER=fixture_admin PGDATABASE=postgres
psql -X -q -v ON_ERROR_STOP=1 <<'SQL'
CREATE ROLE fixture_migration LOGIN;
CREATE ROLE fixture_web LOGIN NOINHERIT;
CREATE ROLE fixture_worker LOGIN;
CREATE DATABASE fixture_db OWNER fixture_migration;
SQL
export PGDATABASE=fixture_db
for migration in "$root"/prisma/migrations/*/migration.sql; do
  PGOPTIONS='-c role=fixture_migration' psql -X -q -v ON_ERROR_STOP=1 -f "$migration" >/dev/null
done
psql -X -q -v ON_ERROR_STOP=1 <<'SQL'
CREATE TABLE public._prisma_migrations (migration_name text, finished_at timestamptz, rolled_back_at timestamptz);
INSERT INTO public._prisma_migrations VALUES ('20261231001500_restricted_retention', now(), NULL);
GRANT EXECUTE ON FUNCTION public.queued_upload_held(text), public.erase_expired_retention() TO fixture_worker;
SQL
psql -X -q -v ON_ERROR_STOP=1 -f "$root/scripts/test-restricted-retention.sql" >/dev/null
check() {
  psql -X -q -v web_role="${1:-fixture_web}" -v worker_role=fixture_worker \
    -v migration_role=fixture_migration -f "$root/scripts/verify-restricted-retention-roles.sql"
}
sql() { psql -X -q -v ON_ERROR_STOP=1 -c "$1" >/dev/null; }
expect_failure() {
  if check "$@" >"$tmp/check.log" 2>&1; then
    echo 'Unexpected preflight success' >&2
    exit 1
  fi
  grep -q 'restricted_retention_preflight_failed\|division by zero' "$tmp/check.log" || {
    cat "$tmp/check.log" >&2; exit 1;
  }
}
check
expect_failure missing_role
sql 'GRANT EXECUTE ON FUNCTION public.erase_expired_retention() TO fixture_web'
expect_failure
sql 'REVOKE EXECUTE ON FUNCTION public.erase_expired_retention() FROM fixture_web'
sql 'GRANT fixture_migration TO fixture_web'
expect_failure
sql 'REVOKE fixture_migration FROM fixture_web'
sql 'GRANT pg_read_server_files TO fixture_web'
expect_failure
sql 'REVOKE pg_read_server_files FROM fixture_web'
sql 'GRANT SELECT (evidence) ON anshkosh_retention.record TO fixture_web'
expect_failure
sql 'REVOKE SELECT (evidence) ON anshkosh_retention.record FROM fixture_web'
sql 'REVOKE EXECUTE ON FUNCTION public.queued_upload_held(text) FROM fixture_worker'
expect_failure
sql 'GRANT EXECUTE ON FUNCTION public.queued_upload_held(text) TO fixture_worker'
sql 'DELETE FROM public._prisma_migrations'
expect_failure
sql "INSERT INTO public._prisma_migrations VALUES ('20261231001500_restricted_retention', now(), NULL)"
check
echo 'Disposable retention and role preflight tests passed.'
