import "server-only";
import type Stripe from "stripe";
import { getDb, type Queryable } from "@/lib/db";
import { env } from "@/lib/env";
import { getStripe } from "@/lib/stripe";
import { audit } from "@/lib/audit";
import { track } from "@/lib/analytics";
import { sendEmail } from "@/lib/email";
import { formatPrice } from "@/config/pricing";

export interface Plan {
  id: string; name: string; interval: "year" | "month" | "none"; amountMinor: number; currency: string; active: boolean;
  founding: boolean; renewsAtMinor: number | null; description: string; features: string[]; stripePriceId: string | null; sortOrder: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapPlan = (r: any): Plan => ({
  id: r.id, name: r.name, interval: r.interval, amountMinor: r.amount_minor, currency: r.currency, active: r.active, founding: r.founding,
  renewsAtMinor: r.renews_at_minor, description: r.description, features: r.features, stripePriceId: r.stripe_price_id, sortOrder: r.sort_order,
});

export async function listPlans(opts: { includeInactive?: boolean } = {}): Promise<Plan[]> {
  const db = await getDb();
  const flags = await db.query<{ key: string; enabled: boolean }>("select key, enabled from public.feature_flags where key in ('monthly_plan','founding_offer')");
  const flag = (k: string) => flags.find((f) => f.key === k)?.enabled ?? false;
  const plans = (await db.query("select * from public.subscription_plans order by sort_order")).map(mapPlan);
  if (opts.includeInactive) return plans;
  return plans.filter((p) => p.active && (p.interval !== "month" || flag("monthly_plan")) && (!p.founding || flag("founding_offer")));
}

export async function getPlan(id: string): Promise<Plan | null> {
  return (await listPlans()).find((p) => p.id === id) ?? null;
}

export interface SubscriptionView {
  id: string; planId: string | null; planName: string | null; status: string; provider: "stripe" | "manual_grant";
  currentPeriodEnd: Date | null; cancelAtPeriodEnd: boolean; stripeCustomerId: string | null; stripeSubscriptionId: string | null;
}

export async function getSubscription(userId: string): Promise<SubscriptionView | null> {
  const db = await getDb();
  const [r] = await db.query<{
    id: string; plan_id: string | null; name: string | null; status: string; provider: "stripe" | "manual_grant"; current_period_end: Date | null;
    cancel_at_period_end: boolean; stripe_customer_id: string | null; stripe_subscription_id: string | null;
  }>(
    `select s.*, p.name from public.subscriptions s left join public.subscription_plans p on p.id = s.plan_id
     where s.user_id = $1 order by (s.status in ('active','trialing','past_due')) desc, s.updated_at desc limit 1`,
    [userId],
  );
  if (!r) return null;
  return {
    id: r.id, planId: r.plan_id, planName: r.name, status: r.status, provider: r.provider, currentPeriodEnd: r.current_period_end,
    cancelAtPeriodEnd: r.cancel_at_period_end, stripeCustomerId: r.stripe_customer_id, stripeSubscriptionId: r.stripe_subscription_id,
  };
}

export class BillingUnavailableError extends Error {}

/** Create a Stripe Checkout session (test mode until the business is ready). */
export async function createCheckout(userId: string, email: string, planId: string): Promise<string> {
  const stripe = getStripe();
  if (!stripe) throw new BillingUnavailableError("Payments are not configured yet.");
  const plan = await getPlan(planId);
  if (!plan || plan.interval === "none") throw new Error("That plan is not available.");
  if (plan.founding && !process.env.STRIPE_FOUNDING_COUPON_ID) throw new BillingUnavailableError("The founding offer is not configured.");
  const existing = await getSubscription(userId);
  if (existing && ["active", "trialing", "past_due"].includes(existing.status)) throw new Error("You already have an active membership.");

  // Founding plans charge the standard annual price with a one-time first-year coupon, so renewal terms stay transparent.
  const unitAmount = plan.founding ? plan.renewsAtMinor! : plan.amountMinor;
  const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = plan.stripePriceId
    ? { price: plan.stripePriceId, quantity: 1 }
    : {
        quantity: 1,
        price_data: {
          currency: plan.currency,
          unit_amount: unitAmount,
          recurring: { interval: plan.interval as "year" | "month" },
          product_data: { name: `${plan.name}` },
        },
      };
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [lineItem],
    customer: existing?.stripeCustomerId ?? undefined,
    customer_email: existing?.stripeCustomerId ? undefined : email,
    client_reference_id: userId,
    metadata: { user_id: userId, plan_id: plan.id },
    subscription_data: { metadata: { user_id: userId, plan_id: plan.id } },
    ...(plan.founding ? { discounts: [{ coupon: process.env.STRIPE_FOUNDING_COUPON_ID! }] } : { allow_promotion_codes: true }),
    automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === "true" },
    success_url: `${env.siteUrl}/app/profile/subscription?checkout=success`,
    cancel_url: `${env.siteUrl}/pricing?checkout=cancelled`,
  });
  await track("checkout_started", plan.id);
  if (!session.url) throw new Error("Stripe did not return a checkout URL.");
  return session.url;
}

export async function createPortalSession(userId: string): Promise<string> {
  const stripe = getStripe();
  const sub = await getSubscription(userId);
  if (!stripe || !sub?.stripeCustomerId) throw new BillingUnavailableError("Billing portal unavailable.");
  const portal = await stripe.billingPortal.sessions.create({ customer: sub.stripeCustomerId, return_url: `${env.siteUrl}/app/profile/subscription` });
  return portal.url;
}

/** Transparent, two-click cancellation: access continues until the end of the paid period. */
export async function setCancelAtPeriodEnd(userId: string, cancel: boolean): Promise<void> {
  const sub = await getSubscription(userId);
  if (!sub) throw new Error("No membership found.");
  if (sub.provider === "stripe") {
    const stripe = getStripe();
    if (!stripe || !sub.stripeSubscriptionId) throw new BillingUnavailableError("Billing is not configured.");
    await stripe.subscriptions.update(sub.stripeSubscriptionId, { cancel_at_period_end: cancel });
  }
  const db = await getDb();
  await db.query("update public.subscriptions set cancel_at_period_end = $2, updated_at = now() where id = $1", [sub.id, cancel]);
  if (cancel) {
    await track("subscription_canceled");
    const [u] = await db.query<{ email: string }>("select email from auth.users where id = $1", [userId]);
    if (u) await sendEmail(u.email, "cancellation_confirmation", { date: sub.currentPeriodEnd?.toLocaleDateString("en-GB") ?? "the end of your period" });
  }
}

/** Administrative grant (e.g. clinic pilots, support goodwill, demo accounts). Always audited. */
export async function grantManualSubscription(actorId: string | null, userId: string, months: number, q?: Queryable): Promise<void> {
  const db = q ?? (await getDb());
  await db.query(
    `insert into public.subscriptions (user_id, plan_id, status, provider, current_period_end)
     values ($1, 'premium-annual', 'active', 'manual_grant', now() + ($2 || ' months')::interval)`,
    [userId, String(months)],
  );
  await audit(actorId, "subscription.manual_grant", { type: "user", id: userId }, { months }, q);
}

export async function revokeManualSubscriptions(actorId: string, userId: string): Promise<void> {
  const db = await getDb();
  await db.query("update public.subscriptions set status = 'expired', updated_at = now() where user_id = $1 and provider = 'manual_grant' and status = 'active'", [userId]);
  await audit(actorId, "subscription.manual_revoke", { type: "user", id: userId });
}

// ---------------------------------------------------------------- webhooks
function periodEnd(sub: Stripe.Subscription): Date | null {
  // Newer API versions report the period on subscription items.
  const legacy = (sub as unknown as { current_period_end?: number }).current_period_end;
  const item = sub.items?.data?.[0] as unknown as { current_period_end?: number } | undefined;
  const ts = legacy ?? item?.current_period_end;
  return ts ? new Date(ts * 1000) : null;
}

async function upsertFromStripe(q: Queryable, sub: Stripe.Subscription): Promise<string | null> {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  let userId = sub.metadata?.user_id ?? null;
  if (!userId) {
    const [r] = await q.query<{ user_id: string }>("select user_id from public.subscriptions where stripe_customer_id = $1 limit 1", [customerId]);
    userId = r?.user_id ?? null;
  }
  if (!userId) return null;
  const [exists] = await q.query<{ id: string }>("select id from public.profiles where id = $1", [userId]);
  if (!exists) return null;
  const status = ["incomplete", "trialing", "active", "past_due", "canceled", "unpaid"].includes(sub.status) ? sub.status : "expired";
  await q.query(
    `insert into public.subscriptions (user_id, plan_id, status, provider, stripe_customer_id, stripe_subscription_id, current_period_end, cancel_at_period_end)
     values ($1, $2, $3, 'stripe', $4, $5, $6, $7)
     on conflict (stripe_subscription_id) do update set status = excluded.status, current_period_end = excluded.current_period_end,
       cancel_at_period_end = excluded.cancel_at_period_end, plan_id = coalesce(excluded.plan_id, public.subscriptions.plan_id), updated_at = now()`,
    [userId, sub.metadata?.plan_id ?? null, status, customerId, sub.id, periodEnd(sub), sub.cancel_at_period_end],
  );
  return userId;
}

/** Process a verified Stripe event. Idempotent: each event id is processed once. */
export async function handleStripeEvent(event: Stripe.Event, fetchSubscription?: (id: string) => Promise<Stripe.Subscription>): Promise<"processed" | "duplicate" | "ignored"> {
  const db = await getDb();
  // Side effects (analytics, email) run after commit: never call getDb() inside a transaction.
  const after: (() => Promise<unknown>)[] = [];
  const result = await db.tx(async (q): Promise<"processed" | "duplicate" | "ignored"> => {
    const inserted = await q.query("insert into public.stripe_events (id, type) values ($1, $2) on conflict do nothing returning id", [event.id, event.type]);
    if (inserted.length === 0) return "duplicate";
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object as Stripe.Checkout.Session;
        if (s.mode !== "subscription" || !s.subscription) return "ignored";
        const subId = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
        const fetcher = fetchSubscription ?? (async (id: string) => getStripe()!.subscriptions.retrieve(id));
        const sub = await fetcher(subId);
        const userId = await upsertFromStripe(q, sub);
        after.push(() => track("checkout_completed", sub.metadata?.plan_id));
        if (userId) {
          const [u] = await q.query<{ email: string }>("select email from auth.users where id = $1", [userId]);
          if (u) after.push(() => sendEmail(u.email, "membership_confirmation", { plan: sub.metadata?.plan_id ?? "Premium" }).catch(() => undefined));
        }
        return "processed";
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await upsertFromStripe(q, event.data.object as Stripe.Subscription);
        return "processed";
      }
      case "invoice.paid":
      case "invoice.payment_failed": {
        const inv = event.data.object as Stripe.Invoice;
        const customerId = typeof inv.customer === "string" ? inv.customer : inv.customer?.id;
        const [r] = await q.query<{ user_id: string }>("select user_id from public.subscriptions where stripe_customer_id = $1 limit 1", [customerId]);
        await q.query(
          `insert into public.payments (user_id, stripe_invoice_id, amount_minor, currency, status) values ($1, $2, $3, $4, $5)
           on conflict (stripe_invoice_id) do update set status = excluded.status`,
          [r?.user_id ?? null, inv.id, inv.amount_paid ?? inv.amount_due ?? 0, inv.currency, event.type === "invoice.paid" ? "paid" : "failed"],
        );
        return "processed";
      }
      case "charge.refunded": {
        const ch = event.data.object as Stripe.Charge;
        const invoiceId = (ch as unknown as { invoice?: string | null }).invoice;
        if (invoiceId) await q.query("update public.payments set status = 'refunded' where stripe_invoice_id = $1", [invoiceId]);
        return "processed";
      }
      default:
        return "ignored";
    }
  });
  for (const fn of after) await fn();
  return result;
}

export function priceLabel(p: Plan): string {
  const amount = formatPrice(p.amountMinor, p.currency);
  return p.interval === "year" ? `${amount} / year` : p.interval === "month" ? `${amount} / month` : amount;
}
