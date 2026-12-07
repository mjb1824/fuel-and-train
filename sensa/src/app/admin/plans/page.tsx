import { requirePermission } from "@/lib/auth/guards";
import { listPlans } from "@/lib/services/billing";
import { updatePlanAction } from "@/app/actions/admin";
import { stripeMode } from "@/lib/stripe";
import { PageTitle } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

const input = "mt-1 block min-h-11 w-full rounded-xl border border-line px-3";

export default async function PlansPage() {
  await requirePermission("plans.manage");
  const plans = await listPlans({ includeInactive: true });
  return (
    <>
      <PageTitle eyebrow="Billing" title="Subscription plans" intro={<>Stripe: <strong>{stripeMode()}</strong>. The monthly plan and founding offer are also controlled by feature flags. Price changes apply to new purchases; existing subscribers must be notified before any change to their renewal price.</>} />
      <ul className="grid gap-5">
        {plans.map((p) => (
          <li key={p.id} className="rounded-[var(--radius-card)] border border-line bg-white p-5">
            <div className="flex gap-2"><Badge>{p.id}</Badge>{p.founding && <Badge tone="warn">Founding</Badge>}</div>
            <form action={updatePlanAction} className="mt-3 grid gap-3 sm:grid-cols-3">
              <input type="hidden" name="id" value={p.id} />
              <label className="text-sm">Name<input name="name" defaultValue={p.name} className={input} /></label>
              <label className="text-sm">Price ({p.interval})<input name="amount" defaultValue={(p.amountMinor / 100).toFixed(2)} inputMode="decimal" className={input} /></label>
              <label className="text-sm">Currency<input name="currency" defaultValue={p.currency} maxLength={3} className={input} /></label>
              {p.founding && <label className="text-sm">Renews at<input name="renewsAt" defaultValue={p.renewsAtMinor ? (p.renewsAtMinor / 100).toFixed(2) : ""} className={input} /></label>}
              <label className="text-sm">Stripe price ID<input name="stripePriceId" defaultValue={p.stripePriceId ?? ""} placeholder="price_…" className={input} /></label>
              <label className="text-sm sm:col-span-3">Description (shown before purchase)<textarea name="description" defaultValue={p.description} className={`${input} min-h-20 py-2`} /></label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={p.active} className="size-4" />Active</label>
              <Button type="submit" variant="secondary" className="justify-self-start">Save plan</Button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
