# Environment map and owner bootstrap

**Step 1 status:** draft for architecture review · 25 December 2026
**Confirmed client scope:** Nova mobile (iOS/Android) + Nova web, with Aditi as a separate owner web application.

## Environment map

| Environment | Purpose | Clients and services | Data boundary | Exit gate |
| --- | --- | --- | --- | --- |
| Local | Interactive prototype and reference development | Vite on `0.0.0.0:5173`; optional Express reference on `8787`; Docker PostgreSQL/Redis | Fictional browser data only. No real credentials, payments, email, TTS, or AI calls | Build, type checks, router tests, and browser smoke tests pass |
| Development | Feature and integration development | Preview Nova web/mobile development builds; separate Aditi development app; isolated API, PostgreSQL, and Redis | Synthetic users and transactions only. No production secrets or real customer data | Feature tests and preview review pass; no real data is required |
| Staging | Production-like integration and security validation | Separate Nova web and Aditi deployments; shared API; isolated PostgreSQL/Redis; controlled owner test account | Synthetic or explicitly approved test data. No real funds. Owner access requires MFA and network restrictions | Migrations, two-tenant RLS tests, owner authorization tests, backup restore, and security reviews pass |
| Production | Controlled user pilot and launch | Separate Nova mobile/web and Aditi admin deployments; public user API; private owner API; managed PostgreSQL/Redis/KMS | Real user data only after all launch gates are approved. Staged rollout with rollback owners | Pilot acceptance, final owner access review, monitoring, and rollback plan approved |

## Deployment boundaries

- **Nova mobile and Nova web** share the same API, validation rules, design system, and tenant model.
- **Aditi owner admin** is a separate deployment and security boundary. Owner mode in the current prototype is only a preview.
- The **public user API** never exposes owner routes or owner personal-finance tables.
- The **owner API** is reachable only through the approved private network path, with application-level owner authorization in addition to edge controls.
- PostgreSQL remains the transactional source of truth. Redis is used for cache, queues, rate limiting, and authenticated realtime fanout—not as the financial ledger.

## Secret and configuration boundaries

| Value | Allowed location |
| --- | --- |
| Public model/provider names, public API URLs, feature flags | Client configuration after review |
| `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, provider keys, TTS keys, email/Telegram tokens, KMS credentials | Server/worker secret manager only |
| Raw API keys and password-reset tokens | Never stored; show a raw API key once at creation if required, then store only hash and prefix |
| Owner bootstrap credentials | Secure offline/runbook process; never in the Nova client bundle or repository |

No `.env` file or real secret is included in this workspace. `.env.example` files contain placeholders only.

## Owner bootstrap procedure — pending implementation

1. Create the separate Aditi deployment and owner API network boundary first.
2. Bootstrap the initial owner through an approved offline/runbook process, not through a public registration route.
3. Require MFA/passkeys and rotate any initial recovery credentials before use.
4. Restrict owner access with VPN/ZTNA and IP allowlisting at the edge and application layers.
5. Record owner bootstrap and subsequent approval/status changes in the audit log.
6. Perform a final owner access review before production data is enabled.

**Current status:** the environment map and procedure are documented, but environments have not been provisioned and owner bootstrap has not been implemented. These items remain open in Phase 0.
