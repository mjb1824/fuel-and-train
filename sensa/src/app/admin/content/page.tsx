import Link from "next/link";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/rbac";
import { listEditorial } from "@/lib/services/editorial";
import { STATUS_LABELS } from "@/lib/governance";
import { PageTitle } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { FORMAT_LABELS, type WorkflowStatus } from "@/lib/types";

export default async function ContentList({ searchParams }: { searchParams: Promise<{ status?: string; mine?: string; due?: string }> }) {
  const s = await requirePermission("content.view_drafts");
  const sp = await searchParams;
  const status = sp.status && sp.status in STATUS_LABELS ? (sp.status as WorkflowStatus) : undefined;
  const items = await listEditorial({ userId: s.userId, roles: s.roles }, { status, assignedToMe: sp.mine === "1", reviewDue: sp.due === "1" });
  const filters = [["All", ""], ...Object.entries(STATUS_LABELS).map(([k, v]) => [v, `status=${k}`]), ["Assigned to me", "mine=1"], ["Periodic review due", "due=1"]];
  return (
    <>
      <PageTitle eyebrow="Content" title="Lessons & articles" />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {filters.map(([l, q]) => <Link key={l} href={`/admin/content${q ? `?${q}` : ""}`} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm hover:border-plum">{l}</Link>)}
        {can(s.roles, "content.create") && <ButtonLink href="/admin/content/new" className="ml-auto">New draft</ButtonLink>}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Content items ({items.length})</caption>
          <thead className="bg-cream text-xs uppercase tracking-wide text-muted"><tr><th className="p-3">Title</th><th className="p-3">Format</th><th className="p-3">Status</th><th className="p-3">Version</th><th className="p-3">Review</th><th className="p-3">Assigned</th></tr></thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-t border-line">
                <td className="p-3"><Link href={`/admin/content/${i.id}`} className="font-medium text-aubergine underline-offset-2 hover:underline">{i.title}</Link>{i.channel === "journal" && <span className="ml-2 text-xs text-muted">journal</span>}</td>
                <td className="p-3 text-muted">{FORMAT_LABELS[i.format]}</td>
                <td className="p-3"><Badge tone={i.status === "published" ? "sage" : i.status === "in_review" ? "plum" : "neutral"}>{STATUS_LABELS[i.status]}</Badge></td>
                <td className="p-3 text-muted">v{i.currentVersion}{i.publishedVersion ? ` (live v${i.publishedVersion})` : ""}</td>
                <td className="p-3">{i.requiresClinicalReview || i.riskCategories.length ? <Badge tone="warn">Clinical</Badge> : <Badge>Editorial</Badge>}</td>
                <td className="p-3 text-muted">{i.openAssignment?.reviewerName ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
