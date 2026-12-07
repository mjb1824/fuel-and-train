import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/rbac";
import { businessMetrics } from "@/lib/services/admin";
import { listEditorial } from "@/lib/services/editorial";
import { formatPrice } from "@/config/pricing";
import { PageTitle } from "@/components/app/AppShell";
import { STATUS_LABELS } from "@/lib/governance";
import type { WorkflowStatus } from "@/lib/types";

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

export default async function AdminHome() {
  const s = await requirePermission("admin.access");
  const actor = { userId: s.userId, roles: s.roles };
  const content = can(s.roles, "content.view_drafts") ? await listEditorial(actor) : [];
  const byStatus = content.reduce<Record<string, number>>((a, c) => ((a[c.status] = (a[c.status] ?? 0) + 1), a), {});
  const m = can(s.roles, "analytics.view") ? await businessMetrics(actor) : null;
  return (
    <>
      <PageTitle eyebrow="Administration" title="Overview" intro="Aggregate, non-sensitive metrics only. Engagement is not evidence of clinical effectiveness." />
      {content.length > 0 && (
        <section aria-labelledby="ed">
          <h2 id="ed" className="text-2xl text-aubergine">Editorial pipeline</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {(Object.keys(STATUS_LABELS) as WorkflowStatus[]).map((k) => <div key={k} className="rounded-2xl border border-line bg-white p-4"><dt className="text-xs text-muted">{STATUS_LABELS[k]}</dt><dd className="font-display text-3xl text-aubergine">{byStatus[k] ?? 0}</dd></div>)}
          </dl>
        </section>
      )}
      {m && (
        <section aria-labelledby="biz" className="mt-10">
          <h2 id="biz" className="text-2xl text-aubergine">Business (last 30 days where relevant)</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Accounts", m.users], ["Registrations (30d)", m.registrations_30d], ["Active subscriptions", m.active_subs],
              ["Annual / monthly", `${m.annual_subs} / ${m.monthly_subs}`], ["MRR (Stripe)", formatPrice(m.mrrMinor, "eur")], ["ARR (Stripe)", formatPrice(m.arrMinor, "eur")],
              ["Churn (30d)", pct(m.churn30d)], ["Set to renew", m.renewing], ["Refund rate", pct(m.refundRate)],
              ["Public page views (30d)", m.pageViews30d], ["Registration conversion", pct(m.registrationConversion)],
              ["Checkout started → completed", `${m.checkoutStarted} → ${m.checkoutCompleted}`], ["Free-to-paid", pct(m.freeToPaid)], ["Onboarding completed", m.onboarded],
              ["Lessons viewed (all members)", m.engagement.viewed], ["Learning minutes (all)", m.engagement.minutes],
              ["Usefulness (avg of " + m.feedback.n + ")", m.feedback.usefulness ? m.feedback.usefulness.toFixed(1) + " / 5" : "—"],
              ["Accessibility (avg)", m.feedback.accessibility ? m.feedback.accessibility.toFixed(1) + " / 5" : "—"],
            ].map(([k, v]) => <div key={String(k)} className="rounded-2xl border border-line bg-white p-4"><dt className="text-xs text-muted">{k}</dt><dd className="mt-1 font-display text-3xl text-aubergine">{v}</dd></div>)}
          </dl>
          <p className="mt-4 text-sm text-muted">Customer acquisition cost requires marketing spend data and is not tracked here. No individual-level health or viewing data is shown on this page.</p>
          {m.topPages.length > 0 && (
            <div className="mt-6 rounded-2xl border border-line bg-white p-4"><h3 className="font-sans text-sm font-semibold">Top public pages</h3><ul className="mt-2 grid gap-1 text-sm">{m.topPages.map((p) => <li key={p.dimension} className="flex justify-between"><span>{p.dimension}</span><span>{p.n}</span></li>)}</ul></div>
          )}
        </section>
      )}
    </>
  );
}
