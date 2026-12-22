# Architecture

Octifex is a Next.js application with server-managed PostgreSQL access. The browser never receives database credentials. The runtime supports an employee portal, provider command centre, platform administration and a shared HR desk.

```mermaid
flowchart LR
  Browser[Employee or provider browser] --> Shell[Persistent workspace layout]
  Shell --> Features[Feature components loaded on demand]
  Features --> API[Authenticated Next.js API]
  API --> Policy[Tenant and role authorization]
  Policy --> Database[(PostgreSQL: octifex schema)]
  Browser <-->|WebRTC media and control| Peer[Invited participant]
  API --> Signaling[Authorized call signaling]
```

## Application layers

- `app/(workspace)/layout.tsx` keeps the workspace mounted during navigation. Its catch-all page supplies the route boundary; `Workspace` selects the authorized screen from the current path.
- `components/workspace.tsx` manages the signed-in shell, reference data, navigation, notifications and shared mutations. It imports feature screens dynamically so opening one feature does not eagerly load every other screen.
- Feature folders own their screens and supporting components. Shared props and date-input conversions live in `components/shared/`; branding and page headings have separate components.
- `app/api/[...path]/route.ts` handles JSON parsing, origin checks, authentication, transactions and error responses. `lib/server/` implements the business operations.
- `lib/auth.ts` manages password verification and opaque sessions. `lib/db.ts` owns the connection pool and transaction helper.

## Data and access boundaries

Business tables live in the private `octifex` PostgreSQL schema. Tenant IDs, related-record checks, authorized API queries and database foreign keys enforce isolation. RLS is enabled and anonymous/browser roles have no schema access. The current server connection can bypass RLS as the schema owner, so server authorization remains essential.

The workspace polls call presence and refreshes reference data. Inbox and call screens poll their authorized endpoints; media travels directly between peers or through a configured TURN relay. No external realtime broker is required by the current implementation.

## Compatibility

The top-level `modules.tsx`, `communication.tsx` and `administration.tsx` files re-export the feature components. Existing imports remain supported while workspace navigation uses the individual feature files directly.
