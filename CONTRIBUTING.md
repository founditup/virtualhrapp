# Contributing

Use Node.js 22 and PostgreSQL 17. Run `npm ci`, copy `.env.example` to `.env.local`, and configure a local database before development. Never commit credentials, production exports, or employee records.

Run `npm run build`, `npm run typecheck`, and `npm test` before opening a pull request. Tests require a local PostgreSQL account with permission to create and drop disposable databases. They refuse remote database URLs. CI provisions a separate PostgreSQL service and never accesses production.

Database changes belong in a new ordered SQL file under `supabase/migrations/`. Keep existing migrations unchanged because the runner verifies their checksums. Exercise both tenant isolation and role authorization when changing API behavior. Keep sample fixtures fictional.

Production environment configuration, database migrations, and deployment are separate operational steps. A successful build does not establish working physical-device media capture or TURN connectivity; follow the device testing guidance in README.md.
