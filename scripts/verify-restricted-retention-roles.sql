-- Read-only PostgreSQL/psql preflight. Supply web_role, worker_role and
-- migration_role with -v name=role. Run as an authorised catalog auditor.
-- This checks catalog state only; it never reads retained evidence or calls
-- maintenance functions. A failed check exits psql with an error.
\set ON_ERROR_STOP on
BEGIN READ ONLY;

WITH roles AS (
  SELECT :'web_role'::text AS web, :'worker_role'::text AS worker,
         :'migration_role'::text AS migration
), identities AS (
  SELECT r.*, w.oid AS web_oid, k.oid AS worker_oid, m.oid AS migration_oid
  FROM roles r
  LEFT JOIN pg_roles w ON w.rolname = r.web
  LEFT JOIN pg_roles k ON k.rolname = r.worker
  LEFT JOIN pg_roles m ON m.rolname = r.migration
), runtime AS (
  -- MEMBER also catches roles reachable via SET ROLE with NOINHERIT.
  SELECT i.*, p.oid AS runtime_oid, p.rolname AS runtime_name
  FROM identities i CROSS JOIN pg_roles p
  WHERE p.oid IN (i.web_oid, i.worker_oid)
), reachable AS (
  SELECT r.*, p.oid AS reachable_oid, p.rolsuper, p.rolcreaterole,
         p.rolcreatedb, p.rolreplication, p.rolbypassrls
  FROM runtime r JOIN pg_roles p ON pg_has_role(r.runtime_oid, p.oid, 'MEMBER')
), objects AS (
  SELECT to_regnamespace('anshkosh_retention') AS ns,
         to_regclass('anshkosh_retention.record') AS tbl,
         to_regprocedure('public.queued_upload_held(text)') AS held,
         to_regprocedure('public.erase_expired_retention()') AS erase
), checks AS (
  SELECT 'distinct existing identities' AS check_name,
    web_oid IS NOT NULL AND worker_oid IS NOT NULL AND migration_oid IS NOT NULL
    AND web_oid <> worker_oid AND web_oid <> migration_oid AND worker_oid <> migration_oid
    AND coalesce((SELECT rolcanlogin FROM pg_roles WHERE oid = web_oid), false)
    AND coalesce((SELECT rolcanlogin FROM pg_roles WHERE oid = worker_oid), false) AS ok
  FROM identities
  UNION ALL
  SELECT 'retention objects present and owned by migration role',
    coalesce((SELECT nspowner = migration_oid FROM pg_namespace WHERE oid = ns), false)
    AND coalesce((SELECT relowner = migration_oid AND relkind = 'r' FROM pg_class WHERE oid = tbl), false)
    AND coalesce((SELECT proowner = migration_oid AND prosecdef FROM pg_proc WHERE oid = held), false)
    AND coalesce((SELECT proowner = migration_oid AND prosecdef FROM pg_proc WHERE oid = erase), false)
  FROM objects CROSS JOIN identities
  UNION ALL
  SELECT 'retention trigger functions owned by migration role',
    (SELECT count(DISTINCT p.proname) = 2 FROM pg_proc p CROSS JOIN objects o CROSS JOIN identities i
      WHERE p.pronamespace = o.ns AND p.proname IN ('registration', 'removal')
        AND p.pronargs = 0 AND p.prosecdef AND p.proowner = i.migration_oid)
  UNION ALL
  SELECT 'runtime cannot assume privileged or owner roles',
    NOT EXISTS (SELECT FROM reachable x CROSS JOIN pg_database d
      WHERE d.datname = current_database() AND
      (x.rolsuper OR x.rolcreaterole OR x.rolcreatedb OR x.rolreplication OR x.rolbypassrls
       OR x.reachable_oid IN (x.migration_oid, d.datdba)
       OR x.reachable_oid IN (SELECT oid FROM pg_roles WHERE rolname IN
         ('pg_execute_server_program', 'pg_read_server_files', 'pg_write_server_files'))))
  UNION ALL
  SELECT 'runtime has no retention schema or table privileges',
    NOT EXISTS (SELECT FROM reachable r CROSS JOIN objects o
      WHERE coalesce(has_schema_privilege(r.reachable_oid, o.ns, 'USAGE,CREATE'), false)
         OR coalesce(has_table_privilege(r.reachable_oid, o.tbl, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'), false)
         OR coalesce(has_any_column_privilege(r.reachable_oid, o.tbl, 'SELECT,INSERT,UPDATE,REFERENCES'), false))
  UNION ALL
  SELECT 'web cannot execute maintenance functions even after SET ROLE',
    NOT EXISTS (SELECT FROM reachable r CROSS JOIN objects o
      WHERE r.runtime_oid = r.web_oid AND
        (coalesce(has_function_privilege(r.reachable_oid, o.held, 'EXECUTE'), false)
         OR coalesce(has_function_privilege(r.reachable_oid, o.erase, 'EXECUTE'), false)))
  UNION ALL
  SELECT 'worker can execute both maintenance functions',
    coalesce(has_function_privilege(worker_oid, held, 'EXECUTE'), false)
    AND coalesce(has_function_privilege(worker_oid, erase, 'EXECUTE'), false)
  FROM identities CROSS JOIN objects
  UNION ALL
  SELECT 'restricted retention migration recorded as applied',
    EXISTS (SELECT FROM public._prisma_migrations
      WHERE migration_name = '20261231001500_restricted_retention'
        AND finished_at IS NOT NULL AND rolled_back_at IS NULL)
)
SELECT bool_and(coalesce(ok, false)) AS passed,
       coalesce(string_agg(check_name, ', ' ORDER BY check_name) FILTER (WHERE NOT coalesce(ok, false)), 'none') AS failures
FROM checks
\gset
\echo Failed checks: :failures
\if :passed
  COMMIT;
  \echo Restricted retention role checks passed.
\else
  -- ON_ERROR_STOP makes this a nonzero exit for deployment tooling.
  SELECT 1 / 0 AS restricted_retention_preflight_failed;
\endif
