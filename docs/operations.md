# Operations

## Routine checks

`GET /api/health` reports database readiness without exposing credentials. Monitor failures, latency, database connections and storage growth on the deployment host. Application errors include request IDs where available; use them to correlate an incident with server logs.

Run `npm run db:maintenance` from a configured operator environment on an hourly host schedule. It removes expired sessions, invitation tokens, signaling entries, rate-limit records and retry keys. Deployment does not automatically configure this host schedule.

## Release process

1. Review migrations and environment changes.
2. Require a passing production build, TypeScript check and automated test suite.
3. Back up the database and verify recovery access before schema changes.
4. Apply migrations and deploy the reviewed application revision.
5. Check health, sign-in, role-sensitive workflows, document access and physical-device calls.

Keep the last verified application revision available for a code rollback. A code rollback does not reverse SQL migrations. Recover database state using a reviewed forward migration or a verified backup/restore procedure.

## Incident handling

For authentication incidents, use the application controls to deactivate affected users and revoke access. Administrative identity changes invalidate sessions and links. For a compromised infrastructure credential, rotate it at the provider and update deployment environment variables; source control contains only placeholders.

For failed calls, distinguish API availability from microphone/camera permissions and peer network connectivity. See [Calls and screen sharing](calls-and-screen-sharing.md). Do not infer audio/video delivery from a successful signaling request alone.

## Current service boundaries

Invitation/reset link delivery is manual. There is no configured SMS, email verification, payment collection, federated identity, malware scanning or external realtime broker. Documents are stored in PostgreSQL with application upload limits. Retention, backup scheduling, monitoring, capacity planning and physical-device verification remain deployment operations.
