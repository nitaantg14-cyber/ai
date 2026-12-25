# NOVA + ADITI — threat model

**Step 1 status:** draft for security review · 25 December 2026
**Scope:** Nova mobile/web, Aditi owner admin, public/owner APIs, PostgreSQL, Redis, AI/support workflow, and delivery pipeline.

This is a defense-in-depth model, not a claim of absolute security. No real user data or funds should be enabled until the listed controls and tests are implemented and approved.

| Threat / asset | Likely impact | Required controls | Evidence required before launch |
| --- | --- | --- | --- |
| Account takeover or compromised user session | Financial data exposure or unauthorized transactions | Email verification, MFA/passkeys where appropriate, rotating refresh tokens, device sessions, login alerts, self-serve reset | Login/session tests, new-login alert test, revocation test |
| Cross-tenant data access | One user reads or changes another user’s finance data | Derive identity from verified session; tenant transaction; RLS; `SET LOCAL ROLE`; scoped SQL and column grants | Two-tenant read/write tests return zero rows or authorization failures |
| Owner privilege escalation | Owner controls or private finance exposed to users | Separate admin deployment/API, RBAC, owner MFA, VPN/ZTNA/IP allowlist, no owner routes in Nova bundle | Owner authorization tests and network-boundary review |
| Prompt injection or support-draft leakage | Sensitive context disclosed through an AI draft | Validate/redact input, minimum authorized context, versioned adapter, evaluation tests, pending drafts only | Prompt-injection suite and draft-leakage tests pass |
| Aditi auto-sends or wrong-owner approval | Unapproved customer communication | Fail-closed routing, owner-bound approval, transactional status/audit update, delivery worker only after approval | Approval identity tests and audit-event tests pass |
| API-key theft | Unauthorized API access | Scoped keys, hashes/prefixes only, secret manager, rotation/revocation, audited creation | Key lifecycle and revocation tests; no raw keys in logs or bundles |
| DDoS or API abuse | Service outage and cost impact | CDN/WAF, bot controls, rate limits, body limits, load testing, health alerts | Load-test report and alert/runbook review |
| Backup corruption or ransomware | Loss of financial/audit data | Encrypted backups, restricted retention, immutable audit controls, restore runbook | Documented successful restore test |
| Owner-account compromise | Support approvals, user suspension, private owner finance exposure | Separate owner boundary, MFA/passkeys, network restrictions, approval audit, break-glass procedure | Owner access review and incident drill |
| Sensitive data in client bundles | Secrets or private data exposed to users | Server-only secrets, bundle review, no real data in prototype, secure mobile storage | CI secret scan and client bundle review |
| Financial integrity errors | Incorrect balances, duplicate charges, reconciliation failures | Integer minor units, transactional writes, idempotency keys, reconciliation and audit tests | Financial write and duplicate-request tests pass |
| False E2EE claims | Users rely on encryption that does not exist | Do not label normal chat storage as E2EE; design keys, rotation, revocation, and owner recovery if required | Security design review and independent assessment |

## Residual launch gates

- Architecture and threat-model sign-off.
- Two-tenant RLS and owner authorization tests in CI.
- Aditi approval bound to verified owner identity with audit evidence.
- Successful encrypted backup restore evidence.
- Critical alerts reach the owner and incident runbooks are tested.
- Separate Aditi deployment protected by MFA and network controls.
- Accessibility, reduced motion, English-only content, and dark/light modes verified.
- Independent penetration test and staged rollback plan approved.
