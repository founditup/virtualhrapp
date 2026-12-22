# PostgreSQL database

## Schema and migrations

The canonical schema history is `supabase/migrations/`. The initial schema and later migrations cover request/chat data, idempotency, profile images, call lifecycle, company approval, platform authority and usage activity. All application tables belong to the private `octifex` schema.

`node scripts/migrate.mjs` reads pending SQL files in sorted order, records their checksums and runs transactionally. Do not modify an applied migration. Add a new SQL migration for future schema changes and verify it against a disposable database before production.

## Connection model

The Next.js backend uses `pg` with a bounded pool, connection timeout, idle timeout and statement timeout. Credentials belong only in server environment configuration. Remote connections use verified TLS; configure the provider's trusted CA where required.

Supabase is used as PostgreSQL hosting. The application uses its own authentication and server-side SQL. Keep `octifex` out of exposed Supabase API schemas and do not grant browser roles direct table access without a separately designed authorization model.

## Samples and tests

`scripts/sample-data.json` contains fictional development fixtures. The sample seed script is intentionally restricted to localhost database names ending in `_demo` and refuses a non-empty database. Supply a sample password explicitly; never seed customer production databases as part of deployment.

The automated test runner creates and drops its own randomly named local database. It refuses remote URLs. A database account with local create/drop privileges is required; GitHub CI provisions a disposable PostgreSQL service for this purpose.

## Backups

`scripts/export.mjs` exports PostgreSQL backups using `pg_dump`. Set `PG_DUMP_BIN` when needed to select a compatible version. Exports can contain sensitive employee documents and account records, so keep them outside Git, restrict access and protect stored copies. Validate restore procedures on an isolated destination before relying on them for recovery.
