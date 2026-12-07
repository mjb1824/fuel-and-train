# Deployment

Target: **Vercel** (Next.js) + **Supabase** (Postgres + Auth) + **Stripe** (test mode first) + **Resend** (email).
Choose EU regions for Supabase and Vercel functions if you serve EU members.

## 1. Supabase

1. Create a project. In *Authentication → Providers* enable email/password; require email confirmation.
   Set the Site URL and redirect URL to `https://<your-domain>/app`.
2. Customise auth email templates to be discreet (no mention of symptoms or sexual topics in subjects).
3. Apply migrations (do **not** apply `db/shim` — Supabase already provides `auth.users`, `auth.uid()` and the
   `anon`/`authenticated`/`service_role` roles):
   ```bash
   DATABASE_URL="postgres://postgres.<ref>:<password>@<pooler-host>:5432/postgres" npm run db:migrate
   DATABASE_URL=... npm run db:seed        # catalogue as drafts; never pass --demo in production
   ```
   The migrations create a trigger on `auth.users` that creates the profile row.
4. Create the first super admin after they register:
   ```sql
   insert into public.user_roles (user_id, role) select id, 'super_admin' from auth.users where email = '<email>';
   ```
5. **Database role for the app.** The server connects with `DATABASE_URL`. Member queries switch to the
   `authenticated` role per transaction, so the connecting role must be a member of `authenticated`
   (the default `postgres` role on Supabase is). Catalogue/staff queries run as the connecting role with
   application-level permission checks. Role switching uses `set local`, so it is scoped to a single
   transaction and is safe with Supabase's poolers; the session pooler (port 5432) is the simplest choice.
6. Enable Point-in-Time Recovery / backups and restrict dashboard access to named staff.

## 2. Stripe (test mode)

1. Use **test** keys (`sk_test_…`). Live keys are refused unless `STRIPE_ALLOW_LIVE_MODE=true`.
2. Optionally create Products/Prices and paste their price IDs into *Admin → Plans*; otherwise prices are
   created inline from the plan configuration at checkout.
3. Founding offer: create a coupon for the first-year discount (duration `once`), set `STRIPE_FOUNDING_COUPON_ID`
   and turn on the `founding_offer` flag. The renewal price is shown before purchase and must be acknowledged.
4. Enable the **Customer Portal** (cancel at period end, update payment method, invoices).
5. Add a webhook endpoint `https://<domain>/api/stripe/webhook` with events:
   `checkout.session.completed`, `customer.subscription.created|updated|deleted`, `invoice.paid`,
   `invoice.payment_failed`, `charge.refunded`. Put the signing secret in `STRIPE_WEBHOOK_SECRET`.
   Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
6. Configure Stripe Tax before setting `STRIPE_AUTOMATIC_TAX=true`. Statement descriptor should be discreet.

## 3. Vercel

- Root directory: `sensa`. Build: `npm run build`. Node 20+.
- Environment variables: see `.env.example`. `SENSA_DEMO_MODE` must be unset/false; the app refuses to run
  without `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Do not deploy the demo build to a public domain; if you need a public preview, keep demo mode on (it is
  `noindex`, labelled, and uses fictional accounts only).

## 4. Email

Set `RESEND_API_KEY` and a verified `EMAIL_FROM` domain (SPF/DKIM/DMARC). Without a key, emails are written to the
`email_outbox` table and visible in *Admin → Emails*.

## 5. Pre-launch checklist

- [ ] All items in [CLINICAL_AND_LEGAL.md](CLINICAL_AND_LEGAL.md) resolved
- [ ] Placeholder experts replaced and credentials verified (Admin → Experts)
- [ ] Every published lesson clinically reviewed; placeholder media replaced
- [ ] Stripe tested end to end in test mode (checkout, portal cancel, failed payment, refund, webhooks)
- [ ] Security review / penetration test; dependency audit
- [ ] Accessibility audit with assistive-technology users (automated axe checks are in CI only)
- [ ] Incident response, data-breach and DPIA procedures in place
