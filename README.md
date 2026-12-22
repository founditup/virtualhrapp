<p align="center">
  <img src="public/brand/logo.svg" alt="Octifex Virtual HR" width="480" />
</p>

<h1 align="center">Octifex Virtual HR</h1>
<p align="center">People, conversations and HR delivery in one workspace.</p>

[![Build and test](https://github.com/founditup/virtualhrapp/actions/workflows/ci.yml/badge.svg)](https://github.com/founditup/virtualhrapp/actions/workflows/ci.yml)

Next.js application with PostgreSQL persistence, role-based HR workflows, private chat, and two-party WebRTC audio/video calls. Includes all application pages, server APIs, versioned database migrations, deployment configuration, isolated integration tests, and optional fictional sample data.

[Live application](https://virtual-hr-app.vercel.app) · [Source repository](https://github.com/founditup/virtualhrapp)

A fresh checkout contains no database credentials or live records. Configure `.env.local` from `.env.example` for development; set environment variables separately on your production host. `npm run dev` runs at http://localhost:3100. See [LOCAL-TESTING.md](LOCAL-TESTING.md) for optional sample accounts and device testing. Production prerequisites and limitations are listed below.

## Explore the platform

| Workspace | Included workflows |
| --- | --- |
| Employee portal | Service requests, private chat, meetings, documents, profile and confidential support |
| Provider command centre | Priority queue, client companies, tasks, deliverables, billing records, sites and analytics |
| Identity and administration | Company signup, approval, invitations, role assignment, access reset and usage reporting |
| In-app communication | Two-party WebRTC audio/video, screen sharing, incoming calls and persistent chat |
| Delivery operations | Audit history, SLA deadlines, policy acknowledgements, automation rules and queue management |

## Documentation

| Guide | What it covers |
| --- | --- |
| [Architecture](docs/architecture.md) | Application layers, feature modules and tenant boundaries |
| [Deployment](docs/deployment.md) | Vercel, Docker, environment configuration and migrations |
| [Identity and access](docs/identity-and-access.md) | Company approval, roles, invitations and session revocation |
| [Calls and screen sharing](docs/calls-and-screen-sharing.md) | Device permissions, signaling, TURN and troubleshooting |
| [Database](docs/database.md) | Schema, migration safety, fixtures and backups |
| [Operations](docs/operations.md) | Maintenance, health checks, recovery and release checks |
| [Local testing](LOCAL-TESTING.md) | Optional demo accounts and two-person testing |
| [Contributing](CONTRIBUTING.md) | Development setup and required checks |

## Repository structure

```text
app/                         Routes, layouts, API, styles and favicon
components/
  admin/                     Company approval, identity and usage panels
  audit/                     Audit history
  brand/                     Shared product logo
  dashboard/                 Employee and provider dashboards
  documents/                 Document library and policy reviews
  inbox/                     Conversations and messaging
  kiosk/                     HR desk and queues
  knowledge/                 Policy assistant
  layout/                    Shared page headings
  meetings/                  Meeting scheduling and call entry
  navigation/                Navigation icons
  people/                    Member settings and access links
  records/                   Clients and configurable delivery records
  requests/                  Request list and detailed case workflow
  shared/                    Module contracts and date inputs
lib/server/                  Authorized PostgreSQL business operations
supabase/migrations/         Canonical ordered schema migrations
scripts/                     Admin, maintenance, export and sample tools
tests/                       Integration and regression checks
docs/                        Architecture and operations guides
public/brand/                SVG product logo and icon
.github/workflows/           Build, TypeScript and isolated PostgreSQL tests
```

The feature modules contain working screens and shared behavior. Workspace navigation loads each feature on demand. `modules.tsx`, `communication.tsx` and `administration.tsx` retain compatibility exports for existing integrations.

For a new Vercel deployment, import this repository as a Next.js project, configure the server variables listed in `.env.example`, set `APP_ORIGIN` to its exact HTTPS origin, and apply migrations using an operator-controlled database connection. Keep `ALLOW_LOCAL_SETUP=false` and demo credentials disabled in production. Existing deployment environments are not stored in Git.

## Sign in, sign up, and company access

Choose **Sign up** to create a new company workspace. Enter the company name, your name, timezone, work email, and a password of at least 14 characters. Registration creates an isolated tenant awaiting platform approval and makes you its delivery administrator. You can sign in to view review status; business access starts after approval. It does not join an existing company or grant access to another tenant. Email addresses are unique across the installation.

Choose **Sign in** for an existing account. To join an existing company, ask its administrator for an invitation instead of signing up. Administrators use **People & settings** to invite members, assign roles and client companies, reissue or revoke invitation links, and deactivate access. Pending members cannot sign in until they accept their invitation and set a password. Deactivation revokes their sessions and outstanding invitation links. Invitation and access-reset links must be shared manually; no email or SMS service is configured.

To onboard a customer, create its company record under **Clients**, then open **Contacts & calls** and invite its contacts. The invited customer receives employee access linked to that client record. Once the account is active, the provider can open a message conversation or start an in-app voice/video call from the contact list.

This is application-managed authentication and identity/access management: server-side password verification, opaque sessions, tenant boundaries, and role authorization. It is not an OAuth/OIDC or SAML identity provider and does not provide federated single sign-on or multi-factor authentication. Email ownership verification is not configured.

`ALLOW_SIGNUP=true` enables registration of new workspaces; set it to `false` to close self-service registration while retaining sign-in and invitations. `ALLOW_LOCAL_SETUP` controls only the legacy one-time localhost bootstrap endpoint and should normally remain `false`.

Local testing can use PostgreSQL 17; this checkout was verified with a local server on port 55432. Configure your own local database in `.env.local`. For a clean deployment, provision the first operator using localhost setup and `admin:access` before enabling public signup; subsequent companies register through **Sign up** and await approval. Its local development connection is not a deployment credential. The source archive excludes `.env.local`.

## Implemented workflows

- Profiles: editable name, job title, phone and bio; validated and normalized photo uploads, removal, and tenant-restricted photo access.
- Inbox: private membership, persistent messages, unread counts, read timestamps, pagination, archive/restore, retry deduplication, and audio/video room entry.
- Requests: real intake, client and owner assignment, SLA deadlines, priority/status updates, messages, internal notes, documents, audit history, and sealed specialist cases.
- Clients, tasks, deliverables, invoices, automation rules, and sites: validated creation/editing, search, pagination, reversible archive, relationship checks, and optimistic concurrency.
- Meetings: participants, private visibility, site scheduling, conflict detection, edit/cancel/complete, and two-party calling.
- Documents: uploads up to 10 MB, permission-checked downloads, approved text policies, acknowledgement tracking, and archive.
- Command centre and analytics: database-derived counts, SLA performance, categories, priority requests, unread messages, tasks, and upcoming meetings.
- Access: company signup, password hashing, expiring opaque sessions, pending-member invitations, one-time invitation/reset links, role/client assignment, invitation revocation, member deactivation, password changes, and immediate session revocation on logout.
- Calling: contact/chat entry points, incoming accept/decline, busy detection, missed-call expiry, private two-person rooms, microphone/camera controls, screen sharing, and end-call cleanup.
- Policy assistant: retrieval from approved text policies. It does not impersonate a human or claim to use an unconfigured AI model.

## UI design

The refreshed UI uses the official Juice-generated inbox design as its anchor: Plus Jakarta Sans, neutral surfaces, compact white navigation, black selected conversations and outgoing bubbles, and Messenger-style conversation controls. Existing modules retain their content and workflows. Juice was used through its signed-in browser Playground; no API key is embedded in the app or required at runtime.

## Run and verify

Requires Node.js 22+, PostgreSQL 17, and npm.

```sh
npm ci
cp .env.example .env.local
# Configure DATABASE_URL and APP_ORIGIN in .env.local.
npm run db:migrate
npm run build
npm start
```

For a new installation, set `ALLOW_SIGNUP=true` and use **Sign up** to create the first company. The same flow can create additional isolated companies. Set it to `false` if new workspaces should no longer be created. Keep `SHOW_DEMO_ACCOUNTS=false` and `LOCAL_DEMO_PASSWORD` empty in deployment.

```sh
npm test
npm run typecheck
npm run db:maintenance
npm run db:export
```

Tests create and remove a separate local database; they never insert fixtures into the working database. `db:maintenance` removes expired sessions, invitation tokens, signaling data, rate-limit entries, and retry keys. Schedule it hourly with your host scheduler.

`db:export` requires a `pg_dump` version at least as new as the database server. Set `PG_DUMP_BIN` if a different version is on PATH. The default export directory is `../database`; an optional first argument selects another directory. Exports can contain sensitive records when used after onboarding; restrict access and encrypt stored backups.

## WebRTC and TURN configuration

Calls stay inside Octifex. A caller can start a voice/video call from a chat, a client contact, or a two-person meeting. The invited contact sees an incoming-call banner and can accept or decline. Both people join the room to enable their media. A room link is an optional entry point and still requires the invited account; it does not create anonymous access.

Unanswered ringing expires after two minutes. Rooms expire after two hours. Busy checks prevent overlapping calls, and repeating the same active call action returns the existing room. Leaving or ending a call stops local media. The browser must grant microphone/camera permissions; unavailable devices and autoplay restrictions are surfaced in the call screen.

Set `APP_ORIGIN` to the exact HTTPS deployment origin. Localhost works for local testing, but a second physical device needs HTTPS. Configure a TURN server for connections that cannot establish a direct route. `RTC_ICE_SERVERS` accepts a JSON array of standard STUN/TURN configurations. For a TURN server configured with a shared REST authentication secret, use:

```dotenv
RTC_ICE_SERVERS=[{"urls":"stun:stun.l.google.com:19302"}]
RTC_TURN_URLS=turn:turn.example.com:3478?transport=udp,turns:turn.example.com:5349?transport=tcp
RTC_TURN_SECRET=REPLACE_WITH_SERVER_SHARED_SECRET
RTC_TURN_TTL_SECONDS=10800
```

The backend creates expiring, per-user TURN credentials for authorized call participants. The shared secret stays on the server. The credential lifetime defaults to three hours and is bounded to one through 24 hours. These settings do not provision a TURN service; configure the matching server and test its relay route separately. Static TURN credentials in `RTC_ICE_SERVERS`, when used, are sent to authorized call participants.

Automated signaling and synthetic transport checks do not establish that physical cameras, speakers, browser permissions, video decoding, or cross-network TURN routes work. Complete a two-person browser/device test before deployment. See [LOCAL-TESTING.md](LOCAL-TESTING.md).

## PostgreSQL and Supabase migrations

The live deployment uses Supabase PostgreSQL. A fresh checkout can use its own PostgreSQL or Supabase database by applying the migrations in `supabase/migrations/`. Database exports are intentionally excluded from Git; `npm run db:export` can create operator-managed backups. The restore commands below apply only if you have created such an export.

Use a fresh destination database and one of these approaches, not both:

- Set `DATABASE_URL` to the destination and run `npm run db:migrate` for an empty schema.
- Restore `octifex.sql` using PostgreSQL 17+ `psql -X --set ON_ERROR_STOP=on --dbname "$DATABASE_URL" --file ../database/octifex.sql`.
- Or use `pg_restore --no-owner --no-acl --dbname "$DATABASE_URL" ../database/octifex.dump`.

Use a direct database connection for migration/export/restore. For the running Next.js server, use a provider-supported pooler connection and a small pool. Configure verified TLS with `DB_SSL=true` and the provider's CA where required. See [Supabase connection documentation](https://supabase.com/docs/guides/database/connecting-to-postgres).

All application tables live in the private `octifex` schema, with RLS enabled and no `anon`/`authenticated` grants. **Do not add this schema to Supabase's exposed API schemas.** This app uses server-side SQL and its own sessions, not Supabase Auth or browser-side database access. The server connects as the schema owner, which bypasses RLS; authorization is enforced in every application API and backed by tenant foreign keys. A dedicated least-privilege deployment role and any future client-side access need separate policies. See [Supabase roles](https://supabase.com/docs/guides/database/postgres/roles).

## Deployment boundaries

See `VERIFICATION.txt` for the checks completed for this delivery. A public production launch still requires deployment-specific verification:

- HTTPS, actual database credentials, backup/restore scheduling, monitoring, and capacity/load testing on the chosen host.
- TURN credentials and real-device, cross-network audio/video tests. WebRTC provides browser-to-browser calls. Telephone-number/PSTN calling requires a telephony gateway and is not implemented here. Meetings may have multiple participants; calling currently supports two people.
- Delivery of invitation/reset links is manual; no email or SMS provider is configured. Invoice records do not charge money or integrate a payment provider.
- Chat and call signaling use authenticated polling; no external realtime broker is configured. Files are stored in PostgreSQL with a 10 MB limit, not object storage. Malware scanning is not configured.
- Security review, operational recovery exercises, and any organization-specific retention requirements before storing sensitive live HR data.

These boundaries are explicit; there are no simulated provider responses or fabricated business records standing in for configured services.


## Platform approvals and usage administration

New public sign-ups create **pending** companies. Users can authenticate and view approval status, but all business APIs remain unavailable until an explicitly designated platform administrator approves the company. Existing companies are preserved as approved. Rejection removes sessions and ends active calls. Approval decisions use version checks and a separate platform audit trail.

Open **Platform admin** (`/admin`) as a platform administrator to review company registrations and see company/user usage. Company administrators see only their own usage and account controls in **People & settings**. Platform privileges are separate from the tenant's `delivery` role; public signup and IAM forms cannot assign them.

The local sample administrator is Meera (`meera@octifex.example`). To designate an operator on another installation, first create an active administrator through local setup in an approved company, then run the following with the operator's database access:

```sh
npm run admin:access -- grant operator@example.com
# Later, remove access if another platform administrator remains:
npm run admin:access -- revoke operator@example.com
```

This administrative CLI invalidates existing sessions. Keep database/operator access restricted. New sign-ups cannot approve themselves, and a company containing active platform administrators cannot have its approval revoked through the panel.

DAU/WAU/MAU count distinct users for UTC calendar windows: today, today plus the prior 6 days, and today plus the prior 29 days. Successful business mutations and visible user interactions generate activity; background polling and call signaling do not. No historic activity is inferred from sample records. Counts are product usage, not time tracking or a measure of employee productivity.

Authorized administrators can change another user's name/email and set a password of at least 14 characters. This revokes sessions, outstanding invitation links and active calls. Passwords are hashed, never returned or included in audit records. Ordinary company administrators cannot manage platform-admin identities. Use Profile for your own password/name changes.

Login, signup and invitation pages use real workplace photography by Annie Spratt: [original photo](https://unsplash.com/photos/group-of-people-using-laptop-computer-QckxruozjRg), used under the [Unsplash License](https://unsplash.com/license). The locally hosted `public/images/workplace-team.webp` is approximately 97 KB. Desktop uses a photographic side panel; mobile uses a compact photo banner. The platform admin header retains the existing editorial illustration (`public/images/hr-team.webp`).

## Live deployment

Production app (new Vercel project): https://virtual-hr-app.vercel.app. PostgreSQL schema and sample data are migrated to Supabase project `bgwkjrbnfumwhndbvgvz` (virtual hr). The Vercel server uses the verified-TLS transaction-pooler endpoint; local runtime uses the same Supabase database with verified TLS. Database credentials stay in server environment variables and are excluded from the source archive. Local fixtures and empty-schema exports remain available separately.

## Performance configuration

Vercel functions run in Singapore (`sin1`) alongside the Supabase database. Call presence uses a small authenticated pulse every four seconds, without overlapping requests; workspace reference data refreshes every minute and after writes. Hidden tabs pause polling. Idle pool clients are released after 30 seconds, and bootstrap reuses its tenant query. Access checks and immediate session revocation remain in place.

Vercel project `virtual-hr-app` is separate from the existing `octifex-software` project. Both use the requested Virtual HR Supabase project; the new deployment has its own APP_ORIGIN and project configuration.

Mobile layouts use 44px touch targets, 16px form text, safe-area padding, scrollable tables, wrapping action rows and a viewport-sized chat composer. The workspace stays mounted across page navigation, while feature components load on demand. Inbox search waits 250ms after typing to avoid a request for every keystroke. Account photography includes a 26 KB mobile variant selected through responsive image sources. The viewport requests content resizing for supported mobile keyboards; verify camera, microphone and screen-sharing availability on target phones before launch.
