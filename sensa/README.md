# SENSA — female pelvic & sexual wellness platform

A production-oriented, mobile-first web app (installable PWA) for pelvic and intimate wellbeing education:
a public marketing site and a private membership app sharing one design system, with clinical content
governance, a privacy-by-design data model, freemium billing via Stripe, a partner academy, an expert
portal and an admin dashboard.

> **Status: pre-launch build with placeholder content.** No lesson has been written or clinically reviewed.
> Expert profiles, credentials, references and legal documents are placeholders. See
> [docs/CLINICAL_AND_LEGAL.md](docs/CLINICAL_AND_LEGAL.md) before any public launch.

## Quick start (local demo — no external services)

```bash
cd sensa
npm install
cp .env.example .env.local   # SENSA_DEMO_MODE=true is the default
npm run dev                  # http://localhost:3000
```

The first request creates an embedded Postgres (PGlite) database in `.data/`, applies migrations
and seeds placeholder content plus fictional demo accounts. A banner marks the demo environment on every
page, and demo mode sets `noindex` everywhere.

Demo accounts (password `demo-password-2026`, also listed on `/signin` in demo mode):

| Email | Role |
|---|---|
| member@demo.sensa.test | Premium member (complimentary grant), sample progress |
| free@demo.sensa.test | Free member |
| partner@demo.sensa.test | Invited partner (Partner Academy only) |
| editor@demo.sensa.test | Content editor |
| reviewer@demo.sensa.test | Clinical reviewer (6 items assigned) |
| expert@demo.sensa.test | Expert contributor (owns one draft) |
| support@demo.sensa.test | Customer support |
| admin@demo.sensa.test | Super admin |

Reset the demo: `npm run db:reset-demo`.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run typecheck` | TypeScript strict check |
| `npm test` | Unit/integration tests (Vitest, in-memory Postgres): governance, RLS isolation, privacy |
| `npm run test:e2e` | Playwright journeys on desktop + Pixel 7, with axe accessibility scans (run `npm run build` first) |
| `npm run db:migrate` | Apply `db/migrations` to `DATABASE_URL` |
| `npm run db:seed` | Seed catalogue (all content as **drafts**); add `-- --demo` for demo accounts (refused in production) |

## Architecture

- **Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4.** Server Components and Server Actions;
  no client-side data fetching of private data.
- **Postgres** with raw SQL (`src/lib/db`). Demo: PGlite. Production: Supabase Postgres via `pg`.
- **Row-level security** on every table. Member data is queried through `asUser()`, which runs each
  transaction as the `authenticated` role with the user's id as the JWT subject, so a bug in application
  code cannot return another member's rows. Health-related data lives in a separate `private_health` schema,
  readable only by its owner and only after explicit consent.
- **Content governance is enforced by the database** (`db/migrations/0002_governance.sql`): content that
  requires clinical review cannot be published without an approving review of that exact version by a
  clinical reviewer who is not the author; versions are immutable; the audit log is append-only.
- **Auth**: demo uses hashed credentials and server-side sessions; production uses Supabase Auth (`src/proxy.ts`
  refreshes the session cookie).
- **RBAC** (`src/lib/rbac.ts`): super admin, content editor, clinical reviewer, expert contributor, customer support,
  member, free user, partner. Admin tools never expose health answers, check-ins or viewing history.
- **Central configuration**: brand (`src/config/brand.ts`), pricing (`src/config/pricing.ts`), feature flags
  (`src/config/features.ts`, editable in admin), locales (`src/config/i18n.ts`), design tokens (`src/app/globals.css`).

```
sensa/
  db/shim/          local-only stand-in for Supabase auth schema (not used on Supabase)
  db/migrations/    schema, governance triggers, RLS policies
  src/app/(site)    public marketing pages
  src/app/(auth)    sign in, register, partner invitation
  src/app/app       member app       src/app/partner   Partner Academy
  src/app/expert    expert portal    src/app/admin     admin dashboard
  src/content/      placeholder content seeds (collections, lessons, programme, experts, legal drafts)
  src/lib/          db, auth, rbac, governance, entitlements, services, analytics, email, stripe
  tests/            unit (Vitest) and e2e (Playwright)
  docs/             deployment, feature status, integrations, clinical & legal requirements
```

## Documentation

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Supabase, Vercel, Stripe, email setup
- [docs/FEATURE_STATUS.md](docs/FEATURE_STATUS.md) — what is built, partial or deferred; known limitations
- [docs/CLINICAL_AND_LEGAL.md](docs/CLINICAL_AND_LEGAL.md) — outstanding clinical, legal and regulatory work
- [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) — video provider, analytics, email, translations
