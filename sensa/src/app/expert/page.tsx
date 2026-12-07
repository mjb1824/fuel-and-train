import Link from "next/link";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/rbac";
import { listEditorial, aggregateEngagement } from "@/lib/services/editorial";
import { STATUS_LABELS } from "@/lib/governance";
import { PageTitle } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Card";

export default async function ExpertHome() {
  const s = await requirePermission("expert.portal");
  const actor = { userId: s.userId, roles: s.roles };
  const [assigned, mine] = await Promise.all([
    can(s.roles, "content.review") ? listEditorial(actor, { assignedToMe: true }) : Promise.resolve([]),
    can(s.roles, "content.edit") ? listEditorial(actor, { mine: true }) : Promise.resolve([]),
  ]);
  const published = [...assigned, ...mine].filter((l) => l.publishedVersion);
  const engagement = await aggregateEngagement(published.map((l) => l.id));
  const Row = ({ l }: { l: (typeof mine)[number] }) => (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
      <Link href={`/expert/content/${l.id}`} className="font-medium text-aubergine underline-offset-2 hover:underline">{l.title}</Link>
      <span className="flex gap-2"><Badge>{STATUS_LABELS[l.status]}</Badge><Badge>v{l.currentVersion}</Badge>{engagement.has(l.id) && <Badge tone="sage">Viewed by {engagement.get(l.id)} members</Badge>}</span>
    </li>
  );
  return (
    <>
      <PageTitle eyebrow="Expert portal" title="Your work" intro="Review assigned content, draft lessons and add references. You see only aggregate, privacy-preserving engagement (counts under 10 are hidden) — never individual member information." />
      {can(s.roles, "content.review") && (
        <section className="mb-10"><h2 className="text-3xl text-aubergine">Assigned for review</h2>
          {assigned.length ? <ul className="mt-4 grid gap-2">{assigned.map((l) => <Row key={l.id} l={l} />)}</ul> : <div className="mt-4"><EmptyState title="Nothing assigned" /></div>}
        </section>
      )}
      {can(s.roles, "content.edit") && (
        <section><h2 className="text-3xl text-aubergine">Your drafts</h2>
          {mine.length ? <ul className="mt-4 grid gap-2">{mine.map((l) => <Row key={l.id} l={l} />)}</ul> : <div className="mt-4"><EmptyState title="No drafts yet"><Link href="/expert/content/new" className="underline">Start a draft</Link></EmptyState></div>}
        </section>
      )}
    </>
  );
}
