import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/guards";
import { getSubscription, listPlans, priceLabel } from "@/lib/services/billing";
import { stripeMode } from "@/lib/stripe";
import { cancelAction, portalAction } from "@/app/actions/member";
import { PageTitle } from "@/components/app/AppShell";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { FormMessage } from "@/components/ui/Field";

export const metadata: Metadata = { title: "Membership" };
const fmt = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(d) : "—");

export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const s = await requireSession();
  const { checkout } = await searchParams;
  const [sub, plans] = await Promise.all([getSubscription(s.userId), listPlans()]);
  const plan = plans.find((p) => p.id === sub?.planId);
  const active = sub && ["active", "trialing", "past_due"].includes(sub.status);
  return (
    <>
      <p className="text-sm"><Link href="/app/profile" className="text-plum underline">← Profile</Link></p>
      <PageTitle eyebrow="Membership" title={active ? "Your Premium membership" : "Your free account"} />
      {checkout === "success" && <div className="mb-6"><FormMessage success="Thank you. Your payment is being confirmed — this can take a moment. Refresh the page if Premium does not appear yet." /></div>}
      {active && sub ? (
        <section className="rounded-[var(--radius-card)] border border-line bg-white p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sage">{sub.status === "past_due" ? "Payment issue" : "Active"}</Badge>
            {sub.cancelAtPeriodEnd && <Badge tone="warn">Cancelled — will not renew</Badge>}
            {sub.provider === "manual_grant" && <Badge>Complimentary access</Badge>}
          </div>
          <dl className="mt-5 grid gap-4 sm:grid-cols-3">
            <div><dt className="text-sm text-muted">Plan</dt><dd className="font-medium">{sub.planName ?? "Premium"}{plan ? ` · ${priceLabel(plan)}` : ""}</dd></div>
            <div><dt className="text-sm text-muted">{sub.cancelAtPeriodEnd ? "Access until" : sub.provider === "manual_grant" ? "Access until" : "Renews on"}</dt><dd className="font-medium">{fmt(sub.currentPeriodEnd)}</dd></div>
            <div><dt className="text-sm text-muted">Billing</dt><dd className="font-medium">{sub.provider === "stripe" ? "Card via Stripe" : "No payment taken"}</dd></div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            {sub.cancelAtPeriodEnd ? (
              <form action={cancelAction}><input type="hidden" name="resume" value="1" /><Button type="submit">Resume membership</Button></form>
            ) : (
              <form action={cancelAction}><Button type="submit" variant="danger">Cancel membership</Button></form>
            )}
            {sub.provider === "stripe" && stripeMode() !== "unconfigured" && (
              <form action={portalAction}><Button type="submit" variant="secondary">Invoices & payment method</Button></form>
            )}
          </div>
          <p className="mt-4 text-sm text-muted">Cancelling stops renewal. You keep access until {fmt(sub.currentPeriodEnd)}. We send a reminder before any renewal. Refund questions: <Link href="/contact" className="underline">contact us</Link>.</p>
        </section>
      ) : (
        <section className="rounded-[var(--radius-card)] bg-cream p-6">
          <p className="text-muted">You can use free lessons for as long as you like. Premium unlocks the full library, programmes, masterclasses and the Partner Academy.</p>
          <div className="mt-5"><ButtonLink href="/pricing">See Premium options</ButtonLink></div>
        </section>
      )}
    </>
  );
}
