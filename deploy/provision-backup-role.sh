#!/usr/bin/env bash
# One-time, owner-approved VPS maintenance. Run as root on the Anshkosh VPS.
# Creates a read-only backup identity and restores pg_hba.conf immediately.
set -euo pipefail
set +x
umask 077
[[ $EUID == 0 ]] || { echo "Root required" >&2; exit 1; }
cd /tmp
shared=/var/www/anshkosh-shared
hba=/var/lib/pgsql/15/data/pg_hba.conf
credential=$shared/backup-db-password
psql=/usr/pgsql-15/bin/psql
[[ -f $hba && ! -e $credential ]] || { echo "Unexpected existing configuration" >&2; exit 1; }
exec 9>"$shared/state/deploy.lock"
flock -n 9 || { echo "Deployment is running" >&2; exit 1; }
original=$(mktemp "${hba}.original.XXXXXX")
candidate=$(mktemp "${hba}.candidate.XXXXXX")
log=$(mktemp /root/anshkosh-backup-role-log.XXXXXX)
secret=$(mktemp /root/anshkosh-backup-role-secret.XXXXXX)
cp -p "$hba" "$original"
{ printf 'local anshkosh postgres peer\n'; cat "$original"; } > "$candidate"
chown --reference="$hba" "$candidate"
chmod --reference="$hba" "$candidate"
installed_hash=$(sha256sum "$candidate" | cut -d' ' -f1)
hba_changed=0
restore_hba() {
  if [[ $hba_changed == 1 ]]; then
    if [[ $(sha256sum "$hba" | cut -d' ' -f1) != "$installed_hash" ]]; then
      echo "HBA changed concurrently; original retained at $original" >&2
      return 1
    fi
    cp -p "$original" "$hba"
    restorecon "$hba" >/dev/null 2>&1 || true
    systemctl reload postgresql-15
    hba_changed=0
  fi
}
cleanup() {
  status=$?
  restore_hba || { echo "HBA restoration needs operator attention" >&2; status=1; }
  if [[ $(sha256sum "$hba" | cut -d' ' -f1) == $(sha256sum "$original" | cut -d' ' -f1) ]]; then rm -f -- "$original"; fi
  rm -f -- "$candidate" "$log" "$secret"
  exit "$status"
}
trap cleanup EXIT
trap 'exit 1' INT TERM HUP
hba_changed=1
cp -p "$candidate" "$hba"
systemctl reload postgresql-15
admin() { runuser -u postgres -- "$psql" -X -w -q -h /var/run/postgresql -d anshkosh -v ON_ERROR_STOP=1 "$@"; }
[[ $(admin -Atc "SELECT count(*) FROM pg_roles WHERE rolname='anshkosh_backup'") == 0 ]] || { echo "Backup role already exists" >&2; exit 1; }
password=$(openssl rand -hex 32)
printf '%s\n' "$password" > "$secret"
install -o deploy -g deploy -m 600 "$secret" "$credential"
if ! admin >"$log" 2>&1 <<SQL
BEGIN;
CREATE ROLE anshkosh_backup LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION BYPASSRLS CONNECTION LIMIT 2 PASSWORD '$password';
ALTER ROLE anshkosh_backup SET default_transaction_read_only = on;
GRANT CONNECT ON DATABASE anshkosh TO anshkosh_backup;
GRANT USAGE ON SCHEMA public, dashboard_totals TO anshkosh_backup;
GRANT SELECT ON ALL TABLES IN SCHEMA public, dashboard_totals TO anshkosh_backup;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public, dashboard_totals TO anshkosh_backup;
ALTER DEFAULT PRIVILEGES FOR ROLE anshkosh IN SCHEMA public GRANT SELECT ON TABLES TO anshkosh_backup;
ALTER DEFAULT PRIVILEGES FOR ROLE anshkosh IN SCHEMA public GRANT SELECT ON SEQUENCES TO anshkosh_backup;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA dashboard_totals GRANT SELECT ON TABLES TO anshkosh_backup;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA dashboard_totals GRANT SELECT ON SEQUENCES TO anshkosh_backup;
DO \$\$
BEGIN
  IF has_database_privilege('anshkosh_backup', 'anshkosh', 'CREATE') OR
     has_schema_privilege('anshkosh_backup', 'public', 'CREATE') OR
     has_schema_privilege('anshkosh_backup', 'dashboard_totals', 'CREATE') OR
     EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
       WHERE n.nspname IN ('public','dashboard_totals') AND c.relkind IN ('r','p','v','m','f')
       AND has_table_privilege('anshkosh_backup', c.oid, 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'))
  THEN RAISE EXCEPTION 'Backup role has unexpected write privileges'; END IF;
END
\$\$;
COMMIT;
SQL
then
  echo "Role provisioning failed; credential retained privately for review" >&2
  exit 1
fi
unset password
restore_hba
PGPASSWORD=$(cat "$credential") /usr/pgsql-15/bin/pg_dump -h 127.0.0.1 -p 5432 -U anshkosh_backup -d anshkosh -Fc --no-sync -f /dev/null
echo "Restricted backup role provisioned and complete dump validated."
