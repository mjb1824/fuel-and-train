# Feature status

Legend: **Built** = implemented and tested · **Partial** = works with stated limits · **Deferred** = behind a flag or not built.

## Acceptance criteria (spec §32)

| Criterion | Status | Evidence |
|---|---|---|
| Application builds | Built | `npm run build` |
| Registration & sign-in | Built | e2e `member.spec.ts`; demo auth + Supabase Auth path |
| Optional, skippable onboarding | Built | e2e "register, skip onboarding" |
| Saving content | Built | e2e "saves it and finds it in Saved" |
| Progress tracking (engagement ≠ clinical improvement) | Built | `/app/progress` |
| Server-side entitlements | Built | `src/lib/entitlements.ts`; e2e "free user sees premium lessons locked" |
| Stripe test checkout | Partial | Implemented (Checkout, portal, webhooks, idempotency); not exercised against Stripe here — needs test keys |
| Cancellation | Built (code) | Cancel-at-period-end in app + Customer Portal; verify with Stripe test keys |
| Admin can edit content | Built | `/admin/content/[id]` creates new immutable versions |
| Reviewer can approve/reject | Built | e2e `governance.spec.ts` |
| Unapproved content cannot be published | Built | DB trigger; unit `governance.test.ts`; e2e |
| RLS isolation | Built | unit `privacy.test.ts` (cross-user, anon, partner) |
| Partner isolation | Built | unit + e2e "partner account is limited" |
| Analytics without sensitive data | Built | unit tests on sanitizer; no third-party scripts; CSP |
| Accessibility tested | Partial | axe (WCAG 2.1 AA rules) on all public pages and main app pages in CI; no manual AT audit yet |
| Documented | Built | this folder |

## Features

| Area | Status | Notes |
|---|---|---|
| Public site (home, about, how it works, programmes, 6 learn hubs, experts, pricing, research, journal, FAQ, professionals, partner resources, contact, legal ×5) | Built | Medical hub text is a draft outline, labelled |
| Member app: Today, gentle mode, Journey (weeks 0–12, no calendar unlocking), Explore + search, collections, Saved, Routines, Progress + optional check-in, Support, Profile, Privacy, Subscription, Partner invite | Built | No streaks or penalties |
| Lesson page (instructor, credentials, review date, objectives, precautions, player, transcript, takeaways, references, related, save, mark viewed, report concern, add to routine, safety prerequisites) | Built | Player is simulated until a video provider is integrated |
| Routine builder | Built | flag `routine_builder` |
| Wellbeing check-in | Built | consent-gated, owner-only, flag `wellbeing_checkin` |
| Partner Academy | Built | separate account, revocable, no access to member data |
| Expert portal | Built | assigned reviews, own drafts, references, aggregate engagement (counts <10 hidden) |
| Admin: overview, content & workflow, reports, experts & credentials, users & roles, plans, flags, support, privacy requests, emails, audit log | Built | RBAC least privilege; audit logged |
| Data export / account deletion / consent withdrawal | Built | self-service |
| SEO: metadata, OG image, sitemap, robots, canonical, hreflang (en), structured data | Built | private + unreviewed content excluded; demo is `noindex` |
| PWA manifest & icons | Built | no offline caching of private content by design |
| i18n | Partial | locale config + translations table; UI strings English only |
| Founding offer, monthly plan | Built | flags `founding_offer` (off), `monthly_plan` (on) |
| Personal stories | Deferred | flag off; no invented testimonials |
| Interactive anatomy, body map | Deferred (Phase 3) | flags off; tables exist |
| Community | Deferred | flag off; needs moderation design |

## Known limitations

- All content is placeholder; seeded lessons are drafts (6 non-clinical orientation items are published).
  In demo mode, drafts are viewable with a clear "draft outline" notice; in production they are not.
- Media playback is simulated; no real video/audio files.
- Rate limiting is in-memory (per instance). Use a shared store (e.g. Upstash/Redis) on multi-instance deployments.
- No 2FA for staff accounts yet — enable Supabase MFA and require it for staff roles before launch.
- UI strings are not yet extracted for translation.
- Emails are sent synchronously; add a queue/retry for production volume.
- Stripe flows are not covered by automated tests against Stripe's API (requires keys).
- No offline mode; the PWA is installable only.
