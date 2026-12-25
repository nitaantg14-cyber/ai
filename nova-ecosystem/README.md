# NOVA + ADITI

A complete interactive finance/support ecosystem prototype with a production-reference backend and PostgreSQL security model.

> **Demo notice:** no real authentication, database, email, payment, TTS, or AI service is connected. Use only fictional data. The owner area is a preview, not a security boundary.

## Run the interactive prototype

From the repository root:

```bash
npm --prefix nova-ecosystem install
npm --prefix nova-ecosystem run dev
```

Open the Vite preview on port **5173**. The server binds to `0.0.0.0` for the workspace preview.

```bash
npm --prefix nova-ecosystem run build   # frontend production build
npm --prefix nova-ecosystem test        # Aditi router/approval tests
npm --prefix nova-ecosystem run type-check
```

### UI design system

The React prototype uses **Tailwind CSS** with local **shadcn/ui-style primitives** (`components.json` and `src/components/ui/`), **Radix UI** dialogs, dropdown menus, switches, and tabs, and **Motion** for reduced-motion-aware page and toast transitions. Storybook contains isolated Button, Badge, Card, and Switch stories.

```bash
npm --prefix nova-ecosystem run storybook       # component playground on port 6006
npm --prefix nova-ecosystem run build:storybook # validate the Storybook build
```

## What works in the local demo

- Cinematic welcome splash with a randomized quote and skip control.
- Responsive dark/light UI, interactive cash-flow chart, category donut, transaction search/filter, and amount privacy toggle.
- Add transactions, create savings goals/contributions, create expense splits, and switch between salary and flexible-income journeys.
- Nova support chat with deterministic answers and ticket creation.
- Four Nova voice preferences (two female, two male) and browser speech preview; production TTS is separate.
- Aditi Support Hub with drafts, regenerate, reject, and owner-approval simulation.
- Global Command health cards, critical alerts, suspend/ban controls, and demo API-key placeholders.
- Isolated owner personal-finance ledger with private expense entry.
- Browser `BroadcastChannel` demo sync between open tabs. This is not the production WebSocket backend.
- Local browser storage for demo settings/data and a reset option in Settings.

## Prototype source map

- `src/app.tsx` — shared state, navigation, modals, demo sync, and interactions.
- `src/components/nova-greeting.tsx` — cinematic dynamic greeting and loading state.
- `src/components/nova-views.tsx` — Nova dashboard, transactions, goals, support, and settings.
- `src/components/admin-views.tsx` — Aditi Support Hub, Global Command, and private owner finance.
- `src/components/ui/` — reusable shadcn-style primitives and isolated Storybook stories.
- `src/lib/aditi-router.js` — browser-demo intent classification and draft routing.

## Production reference

- `backend/src/ai/aditi-router.ts` — typed deterministic router, redaction, and fail-closed approval check.
- `backend/src/ai/aditi-router.test.ts` — four router/approval tests.
- `backend/src/index.ts` — Express API, security middleware, owner routes, and WebSocket startup.
- `backend/src/database.ts` — tenant transaction and fixed-role `SET LOCAL ROLE` helper.
- `backend/src/realtime/index.ts` — authenticated WebSocket + Redis pub/sub audiences.
- `architecture/schema.sql` — PostgreSQL tables, enums, indexes, RLS policies, and privileges.
- `architecture/ARCHITECTURE.md` — stack, deployment boundaries, security layers, API contract, and repository decision matrix.
- `architecture/ENVIRONMENTS.md` — environment map and owner-bootstrap procedure.
- `architecture/THREAT_MODEL.md` — threats, controls, and required launch evidence.
- `architecture/ROADMAP.md` — phased production implementation plan and current Step 1 status.
- `mockups/` — standalone vector UI references.

### Backend setup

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

The runtime database login must be a member of `app_user`, `app_owner`, and `app_ai` so the reference can use `SET LOCAL ROLE`. Never use a superuser connection for tenant traffic. The backend reference is not a running production service.

## Requested integrations

- **Telegram:** no Telegram connector or bot token is configured; no message was sent. `grammY` and `Telegraf` are optional production transport references.
- **GitHub:** the current checkout is the Vercel AI SDK monorepo. Public projects in the screenshots are treated as references, not copied dependencies; review licenses and security before reuse.
- **Gmail:** no email was sent. A handoff can be shared through the normal workspace channel if requested.
- **AI/TTS:** the prototype is deterministic and browser-only. Live model, managed TTS, email, payment, and push integrations remain production gates.

See `architecture/ARCHITECTURE.md` for the complete security and repository guide.
