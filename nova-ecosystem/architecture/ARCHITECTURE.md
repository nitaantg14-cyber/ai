# NOVA + ADITI — architecture and repository decision guide

## Status and security boundary

This directory is a **production reference**, not a claim that the interactive demo is production secure. The browser prototype uses fictional data in `localStorage` and `BroadcastChannel`; it does not connect to a real database, identity provider, payment provider, email provider, TTS provider, or AI model. Do not enter real passwords, OTPs, card details, or financial information.

The production owner console must be a **separate application and API security boundary**. “Owner mode” in the prototype is only a preview switch. It is not a hidden-route security mechanism.

## Confirmed production scope — Step 1

Confirmed on 25 December 2026:

- **Nova mobile:** iOS/Android through React Native + Expo.
- **Nova web:** responsive React/Vite client.
- **Shared foundation:** one API, validation model, design system, and tenant boundary for both Nova clients.
- **Aditi:** a separate owner-only web deployment and API security boundary.
- The current `nova-ecosystem` browser prototype remains a demo/reference until the production monorepo and secure services are implemented.

See [ENVIRONMENTS.md](ENVIRONMENTS.md) for the environment map and owner-bootstrap procedure, and [THREAT_MODEL.md](THREAT_MODEL.md) for threats, controls, and launch evidence.

## Recommended production stack

| Layer | Recommendation | Purpose |
| --- | --- | --- |
| Nova mobile | React Native + Expo + TypeScript + Expo Router | One English-only iOS/Android app with native biometric unlock and push preferences |
| Nova web | React + Vite + TypeScript | Responsive client and this interactive prototype |
| Owner admin | Next.js + React + TypeScript | Separately deployed owner-only control center |
| Motion and charts | Reanimated / React Native SVG; custom SVG or Recharts on web | Accessible motion and charts with reduced-motion support |
| Mobile secrets | Expo SecureStore + expo-local-authentication | Keychain/Keystore-backed tokens and biometric local unlock |
| API / BFF | Node.js + TypeScript + Express | Validation, authorization, webhooks, owner commands, and audit transactions |
| Database | PostgreSQL 15/16 | Transactional source of truth, RLS tenant isolation, migrations, and backups |
| Cache / queues | Redis 7 + BullMQ | Rate limiting, cache, jobs, scheduled work, and realtime pub/sub |
| Realtime | Authenticated WebSocket | User and owner audiences after a short-lived JWT |
| AI | Versioned provider adapter + deterministic router starter | Nova answers, Aditi classification/drafts, redaction, evaluation, and approval workflow |
| Voice | Managed server-side TTS | Four Nova voices and one fixed Aditi female voice; browser speech is demo-only |
| Infrastructure | Managed containers/VMs behind CDN/WAF | Separate user/admin deployments and private service network |
| Observability | OpenTelemetry, structured logs, metrics, tracing, Sentry | Health, latency, errors, security events, and urgent owner notifications |
| Delivery | GitHub Actions, Docker, Terraform | Tests, dependency scans, migrations, previews, and audited releases |

## Deployment boundaries

```text
Nova mobile / Nova web
          |
          | TLS + short-lived user session
          v
   Public API / BFF  ---- Redis cache + rate limits
          |
          v
   PostgreSQL (RLS + tenant transaction)
          |
          +---- WebSocket events (user audience only)

Owner admin (separate deployment)
          |
          | MFA + owner session + IP allowlist / VPN / ZTNA
          v
   Owner API routes (no Nova route exposes them)
          |
          +---- Support queue + Aditi drafts + owner approval audit
          +---- Owner-only personal finance schema/role
```

## Database and tenant enforcement

`schema.sql` contains UUID primary keys, `citext` emails, integer minor units for money, foreign keys, indexes, row-level security, roles, policies, and privileges.

1. The API derives `sub` from a verified session; it never accepts a browser-supplied user ID as authority.
2. `withTenant` starts a transaction, sets `app.user_id` and `app.role`, then executes `SET LOCAL ROLE` using a fixed role allowlist.
3. RLS restricts rows to the tenant. Column grants prevent a user from changing their own role or account status.
4. Owner analytics must use reviewed aggregate views/functions. Owner access to raw user finance tables is intentionally not granted.
5. Test with two user IDs and verify cross-tenant reads/writes return zero rows or fail authorization.
6. The `app_ai` role is only a starting point. Production workers should use narrowly scoped security-definer functions and ticket-specific authorization instead of broad draft access.

Important tables:

- Identity: `users`, `sessions`, `login_events`, `password_resets`.
- Nova finance: `accounts`, `categories`, `transactions`, `expense_splits`.
- Planning: `savings_goals`, `goal_contributions`, `budgets`, `tax_estimates`.
- Support: `support_tickets`, `support_messages`, `ai_drafts`.
- Owner controls: `api_keys`, `admin_alerts`, `system_metrics`, `audit_log`.
- Private owner finance: `owner_profile`, `personal_expenses` — never mixed with user transactions.

## Seven defense-in-depth layers

1. **Edge and transport:** TLS 1.2+, HSTS, CDN/WAF, bot controls, DDoS protection, security headers, and restricted CORS.
2. **Private administration network:** owner API on a private network; VPN/ZTNA plus IP allowlisting at the edge and again at the application.
3. **Identity:** email verification, MFA/passkeys, rotating refresh tokens, device sessions, biometric local unlock, new-login alerts, and self-serve reset.
4. **Authorization and tenancy:** RBAC, owner-only routes, RLS, `SET LOCAL ROLE`, scoped SQL, and separate owner data roles.
5. **API protection:** schema validation, small body limits, rate limits, idempotency for financial writes, request signing where needed, and no admin code in Nova.
6. **Data and key protection:** encryption in transit/at rest, KMS-managed keys, secret manager, hashed API/reset tokens, audited key creation, and retention controls.
7. **Resilience and response:** centralized audit logs, immutable security events, automated encrypted backups with restore tests, health alerts, incident runbooks, and penetration tests.

**E2EE clarification:** the starter provides TLS and database encryption requirements, not end-to-end encryption. If support messages must be E2EE, add per-recipient key pairs, public-key directories, encrypted payloads, key rotation/revocation, and an explicit owner-recovery flow. Do not label a normal chat database as E2EE without that design and independent review.

## API and realtime contract

| Method | Route | Authority |
| --- | --- | --- |
| `GET /api/nova/transactions` | Authenticated Nova user; own rows only |
| `POST /api/nova/transactions` | Authenticated Nova user; validated minor-unit write |
| `GET /api/admin/support` | Owner + admin network policy |
| `POST /api/admin/support/:id/approve` | Owner; transaction + audit event |
| `PATCH /api/admin/users/:id/status` | Owner; suspend/ban with audit |
| `WS /ws` | First message contains a short-lived JWT; no token in URL |

Events have an explicit audience:

```json
{ "type": "transaction.created", "audience": "user", "userId": "…", "payload": {} }
{ "type": "admin.alert.created", "audience": "owner", "payload": {} }
```

Redis pub/sub fans events out across API replicas. Users receive only their own user-audience events; owners receive owner-audience events. Clients re-fetch after reconnect rather than trusting an event as the source of truth.

## Aditi query-routing workflow

The typed starter is in `../backend/src/ai/aditi-router.ts`, with tests beside it.

1. Validate and redact the incoming support message; never request passwords, PINs, or OTPs.
2. Classify intent: `tax`, `transaction`, `security`, `savings`, `budget`, `gig`, or `general`.
3. Assign priority. Security and missing-payment queries enter the urgent queue.
4. Load only the minimum authorized context for that ticket.
5. Generate a deterministic starter draft or a versioned model draft.
6. Store the draft as `pending` with model version and ticket ID.
7. Aditi presents the draft in the owner Support Hub. Nothing auto-sends.
8. The owner approves or rejects; the API writes the approval, status change, and audit event in one transaction.
9. Only then can a delivery worker send the approved message and publish an owner-audited event.

## Repository decision — Step 1

**Decision:** use the self-contained prototype and production reference as the starting point. Do not merge unreviewed repository forks into the runtime. The production monorepo migration is Phase 1 work; the current standalone `nova-ecosystem` directory remains the demo/reference until that migration is approved.

The attached repository screenshots were used as a **reference stack**, not as an instruction to copy every fork into the runtime. Review license, maintenance, architecture, and security before reuse. No account repository source was copied into this implementation.

### Repository decision matrix

| Repository / project | Decision in this handover |
| --- | --- |
| `vercel/ai` (this checkout) | Foundation for the versioned AI provider adapter when a live model is later configured. The demo router is deterministic and makes no network call. |
| `supabase/supabase` | Optional managed PostgreSQL/Auth deployment target. The included schema is portable PostgreSQL and does not require Supabase. |
| `better-auth/better-auth` | Recommended production identity adapter for registration, sessions, MFA/passkeys, and refresh rotation. Not connected in the demo. |
| `getsentry/sentry` | Recommended error/performance observability integration. No Sentry DSN or client SDK is enabled here. |
| `BerriAI/litellm` | Optional versioned model gateway for production providers, cost tracking, guardrails, and load balancing. Not a runtime dependency of the demo. |
| `ollama/ollama` | Optional local model provider for evaluation and self-hosted adapter testing. No model is downloaded or called. |
| `jedisct1/libsodium` | Cryptography reference for production secret/key handling. The reference uses KMS/managed secrets and never stores raw API keys. |
| `openpgpjs/openpgpjs` | Optional E2EE design reference for support messages; not enabled because E2EE requires a separate key/recovery design. |
| `grammyjs/grammY` / `telegraf/telegraf` | Optional Telegram bot transports. No Telegram connector or bot token is configured, so no message is sent. |
| `PostHog/posthog` | Optional product analytics. Analytics is deliberately separate from the tamper-evident security audit log. |
| `semgrep/semgrep` | Recommended CI static-analysis gate for the production monorepo. |
| `OpenHands/OpenHands`, `continue-dev/continue`, `Aider-AI/aider` | Development-agent and pair-programming references for implementation/review workflows, not runtime services. |
| `heygen-com/hyperframes` | Motion/video/mockup reference. This prototype uses lightweight CSS/SVG instead of adding a video-rendering runtime. |
| `nitaantg14-cyber/romantic-rumpel` | Unrelated CodeSandbox prototype; intentionally not imported into the finance application. |

## Local reference commands

From the repository root:

```bash
npm --prefix nova-ecosystem install
npm --prefix nova-ecosystem run dev
```

The Vite server binds to `0.0.0.0:5173`. The backend reference is separate:

```bash
cd nova-ecosystem/backend
docker compose up -d
cp .env.example .env
# Edit .env with local values; replace JWT_SECRET before any real use.
cd ..
npm run dev:api
```

Apply the schema to a fresh local database before using the API:

```bash
set -a; source backend/.env; set +a
psql "$DATABASE_URL" -f architecture/schema.sql
```

The runtime database login must be a member of `app_user`, `app_owner`, and `app_ai` so the reference can use `SET LOCAL ROLE`. Never use a superuser connection for tenant traffic.
