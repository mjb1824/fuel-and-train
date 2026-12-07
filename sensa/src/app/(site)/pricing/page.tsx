import type { Metadata } from "next";
import Link from "next/link";
import { listPlans, priceLabel } from "@/lib/services/billing";
import { getSession } from "@/lib/auth/session";
import { stripeMode } from "@/lib/stripe";
import { freeFeatures, formatPrice } from "@/config/pricing";
import { checkoutAction } from "@/app/actions/member";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { FormMessage } from "@/components/ui/Field";
import { Faq } from "@/components/site/Faq";

export const metadata: Metadata = { title: "Membership & pricing", description: "Start free. Premium membership with transparent renewal terms and two-click cancellation.", alternates: { canonical: "/pricing" } };

export default async function PricingPage({ searchParams }: { searchParams: Promise<{ checkout?: string; ack?: string }> }) {
  const [plans, session, sp] = await Promise.all([listPlans(), getSession(), searchParams]);
  const mode = stripeMode();
  const paid = plans.filter((p) => p.interval !== "none");
  return (
    <>
      <PageHero eyebrow="Membership" title="Start free. Upgrade when it feels right." intro="Clear prices, no hidden terms, and cancellation in two clicks." />
      <Container className="py-16">
        {sp.checkout === "unavailable" && <div className="mb-6"><FormMessage error="Online payments are not switched on yet in this environment. No payment was taken." /></div>}
        {sp.checkout === "error" && <div className="mb-6"><FormMessage error="We could not start checkout. No payment was taken. Please try again." /></div>}
        {sp.checkout === "cancelled" && <div className="mb-6"><FormMessage success="Checkout cancelled. No payment was taken." /></div>}
        {sp.ack === "required" && <div className="mb-6"><FormMessage error="Please confirm you have read the renewal terms." /></div>}
        {mode !== "live" && (
          <p role="note" className="mb-8 rounded-2xl bg-cream p-4 text-sm">
            {mode === "test" ? "Payments are in Stripe test mode. Use Stripe's test cards; no real money is taken." : "Payments are not configured in this environment, so checkout is unavailable. Prices are provisional."}
          </p>
        )}
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="flex flex-col rounded-[var(--radius-card)] border border-line bg-white p-7">
            <h2 className="text-3xl text-aubergine">Free</h2>
            <p className="mt-2 font-display text-4xl">{formatPrice(0, "eur")}</p>
            <ul className="mt-6 grid gap-2 text-sm">{freeFeatures.map((f) => <li key={f} className="flex gap-2"><span aria-hidden="true" className="text-success">✓</span>{f}</li>)}</ul>
            <div className="mt-auto pt-8"><ButtonLink href={session ? "/app" : "/register"} variant="secondary" className="w-full">{session ? "Open my space" : "Create a free account"}</ButtonLink></div>
          </section>
          {paid.map((p) => (
            <section key={p.id} className={`flex flex-col rounded-[var(--radius-card)] p-7 ${p.interval === "year" ? "bg-aubergine text-cream on-dark" : "border border-line bg-white"}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className={`text-3xl ${p.interval === "year" ? "text-white" : "text-aubergine"}`}>{p.name}</h2>
                {p.founding && <Badge tone="warn">Limited founding offer</Badge>}
              </div>
              <p className="mt-2 font-display text-4xl">{priceLabel(p)}</p>
              {p.interval === "year" && !p.founding && <p className="mt-1 text-sm opacity-80">About {formatPrice(Math.round(p.amountMinor / 12), p.currency)} a month, billed yearly</p>}
              <p className="mt-4 text-sm opacity-90">{p.description}</p>
              <ul className="mt-6 grid gap-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><span aria-hidden="true">✓</span>{f}</li>)}</ul>
              <form action={checkoutAction} className="mt-auto grid gap-3 pt-8">
                <input type="hidden" name="planId" value={p.id} />
                <label className="flex items-start gap-2 text-xs leading-relaxed">
                  <input type="checkbox" name="acknowledge" required className="mt-0.5 size-4 shrink-0 accent-lavender" />
                  <span>
                    I understand this is a subscription that {p.founding && p.renewsAtMinor ? `costs ${formatPrice(p.amountMinor, p.currency)} for the first year, then renews at ${formatPrice(p.renewsAtMinor, p.currency)} per year` : `renews every ${p.interval} at ${priceLabel(p)}`}{" "}
                    until I cancel. I can cancel any time in my account; access continues to the end of the paid period. Taxes may apply depending on my country. See <Link href="/legal/terms" className="underline">terms</Link>.
                  </span>
                </label>
                {session ? (
                  <Button type="submit" variant={p.interval === "year" ? "light" : "primary"} disabled={mode === "unconfigured"}>
                    {mode === "unconfigured" ? "Checkout not configured" : `Continue to secure checkout`}
                  </Button>
                ) : (
                  <ButtonLink href="/register" variant={p.interval === "year" ? "light" : "primary"}>Create an account to subscribe</ButtonLink>
                )}
              </form>
            </section>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted">Prices shown in euros and provisional. Payments are processed by Stripe; SENSA never sees or stores your card details. We email a reminder before every annual renewal.</p>
        <div className="mt-16 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="text-4xl text-aubergine">Membership questions</h2>
          <Faq items={[
            { q: "Can I cancel any time?", a: "Yes, in two clicks from Profile → Membership. There are no cancellation fees, calls or retention screens. Access continues until the end of your paid period." },
            { q: "Do you offer refunds?", a: "Refund requests are handled by our support team in line with consumer law in your country. Contact us and we will respond promptly. [Refund policy to be finalised with legal counsel.]" },
            { q: "Will my bank statement mention health topics?", a: "No. Charges appear under a neutral descriptor. [Statement descriptor to be configured in Stripe.]" },
            { q: "Can my clinic sponsor my membership?", a: "Clinic-sponsored access is planned. Healthcare professionals can contact us via the For professionals page." },
          ]} />
        </div>
      </Container>
    </>
  );
}
