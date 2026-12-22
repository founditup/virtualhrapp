# Identity and access

## Company lifecycle

A new signup creates a separate tenant and its company administrator. The tenant starts pending platform review. Its users can authenticate and see review status, but business APIs remain unavailable until approval. Platform administration is provisioned separately from company roles.

| Identity | Main responsibility |
| --- | --- |
| Platform administrator | Review companies and administer platform identities/usage |
| Delivery administrator | Manage company members and provider delivery workflows |
| Consultant / specialist | Perform authorized HR work; specialist access applies to private cases |
| Employee | Use the employee workspace and authorized records/conversations |
| Kiosk | Shared HR desk and queue workflow |

Role authorization is enforced by the API. A hidden button is not an authorization boundary. Clients and related records must also belong to the authorized tenant; sealed cases have additional restrictions.

## Inviting members

Company administrators invite people through People & settings and assign the appropriate role and client relationship. Pending users must accept their one-time invitation and set a password before using the workspace. Links expire and can be revoked or reissued. The current implementation requires manual delivery of invitation and access-reset links.

## Sessions and account changes

Passwords are hashed on the server. The browser receives an opaque session cookie, not the database connection or password hash. Logout and deactivation revoke access. Administrative identity changes revoke sessions and outstanding links, and terminate affected active calls. Account changes and approval decisions are audited.

Profile changes are separate from managing another person's identity. Platform authority cannot be assigned through public signup fields or ordinary company IAM forms. Federated OIDC/SAML, MFA and automatic email ownership verification are not implemented.
