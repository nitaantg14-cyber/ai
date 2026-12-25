# NOVA + ADITI — phased development roadmap

Suggested sequence: approximately 14–18 weeks for a small team, with security gates before any real user data or funds. Timelines are planning estimates, not commitments.

## Phase 0 — Intake, threat model, and repository decision (Week 1)

- [x] Confirm whether the production Nova client is iOS/Android, web, or both — **both mobile and web confirmed on 25 December 2026**.
- [ ] Inventory the owner’s GitHub repositories and licenses; review the decision matrix in `ARCHITECTURE.md`.
- [x] Decide whether to reuse reviewed code or use the self-contained reference — **self-contained reference selected; no unreviewed forks will be merged**.
- [x] Write the threat model — see `THREAT_MODEL.md` for account takeover, cross-tenant access, prompt injection, support-draft leakage, API-key theft, DDoS, backup corruption, and owner-account compromise.
- [ ] Create separate development/staging/production environments and owner bootstrap procedure — the environment map and procedure are drafted in `ENVIRONMENTS.md`; provisioning and implementation remain open.
- **Done when:** architecture sign-off, repository decision, environment map, and threat model are documented. **Current Step 1 status:** platform and repository decisions are documented; environment provisioning and final architecture sign-off are still pending.

## Phase 1 — Foundation and secure data layer (Weeks 2–3)

- [ ] Create the production monorepo: `apps/nova`, `apps/admin`, `apps/api`, `services/worker`, `packages/shared`.
- [ ] Add TypeScript strict mode, linting, tests, and CI dependency scanning.
- [ ] Apply `schema.sql` through versioned migrations on a fresh database.
- [ ] Add PostgreSQL and Redis local services and secret management.
- [ ] Implement registration, email verification, login, refresh rotation, logout, password reset, and login alerts.
- [ ] Implement RLS tests with two tenants and owner-role tests.
- **Done when:** migrations are repeatable in CI and cross-tenant tests pass.

## Phase 2 — Nova core experience (Weeks 4–6)

- [ ] Build onboarding for Fixed Salary and Student/Flexible Income journeys.
- [ ] Build the cinematic Welcome splash, randomized quote loader, reduced-motion behavior, and dark/light themes.
- [ ] Implement transaction entry, categories, history, search/filter, budgets, goals, contributions, and expense splits.
- [ ] Connect interactive charts to server data; store money in minor units.
- [ ] Add push notification preferences and spending-threshold alerts.
- [ ] Add secure token storage and native biometric unlock on supported devices.
- **Done when:** a test user can complete the complete journey without browser-only demo state.

## Phase 3 — Nova AI, voice, and support intake (Weeks 7–8)

- [ ] Add the Nova AI adapter behind a versioned interface; include redaction and evaluation tests.
- [ ] Register four Nova voice options (two female, two male) with the selected TTS provider.
- [ ] Implement transaction explanations, budget guidance, tax-estimate disclaimers, and gig-income tracking.
- [ ] Build Help/Support chat and ticket creation.
- [ ] Route tickets through the Aditi classifier and store pending drafts.
- **Done when:** no AI response can send itself and no credentials/OTPs are requested.

## Phase 4 — Aditi owner control center (Weeks 9–10)

- [ ] Deploy a separate owner web application with MFA and owner-only API routes.
- [ ] Build the Unified Support Hub, draft review, approve/reject, assignment, and audit history.
- [ ] Build Global Command: API-key lifecycle, user suspension/ban, health, and urgent alerts.
- [ ] Build the isolated Personal Finance Tracker using `owner_profile` and `personal_expenses` only.
- [ ] Register Aditi’s single female voice and keep it fixed in owner settings.
- **Done when:** owner approval is required for every draft and owner finance queries cannot access user finance rows.

## Phase 5 — Realtime, resilience, and security hardening (Weeks 11–12)

- [ ] Add authenticated WebSocket subscriptions and Redis pub/sub across replicas.
- [ ] Add reconnect/re-fetch behavior, presence, and event ordering/idempotency keys.
- [ ] Add WAF/DDoS controls, CIDR-aware admin allowlisting, VPN/ZTNA, and rate limits.
- [ ] Add KMS encryption, secret rotation, API-key hashing, audit retention, and backup encryption.
- [ ] Schedule daily backups and perform documented restore tests.
- [ ] Run load tests, prompt-injection tests, authorization tests, and a penetration test.
- **Done when:** security gates and restore/load test reports are approved.

## Phase 6 — Pilot and launch (Weeks 13–16)

- [ ] Invite a small controlled user group; monitor support quality and realtime reliability.
- [ ] Complete accessibility, device, offline, and notification testing.
- [ ] Prepare incident runbooks for breach attempts, server overload, and system errors.
- [ ] Perform final owner access review and revoke unused keys/sessions.
- [ ] Roll out in stages with rollback and owner approval.
- **Done when:** pilot acceptance criteria are met and launch/rollback owners are named.

## Definition of done for production

- No real secret is committed or exposed in a client bundle.
- Two-tenant RLS tests, owner authorization tests, and audit tests pass in CI.
- Aditi drafts cannot auto-send; approval is bound to the owner identity.
- Backups have successful restore evidence; critical alerts reach the owner.
- The admin application is separately deployed and protected by MFA plus network controls.
- Accessibility, reduced motion, English-only content, and dark/light modes are verified.
