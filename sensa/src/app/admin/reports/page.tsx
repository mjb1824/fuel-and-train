import Link from "next/link";
import { requirePermission } from "@/lib/auth/guards";
import { listReports } from "@/lib/services/admin";
import { updateReportAction } from "@/app/actions/admin";
import { PageTitle } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Card";

export default async function ReportsPage() {
  const s = await requirePermission("reports.manage");
  const reports = await listReports({ userId: s.userId, roles: s.roles });
  return (
    <>
      <PageTitle eyebrow="Quality" title="Content reports" intro="Reports of inaccurate, outdated or unsafe content from members and experts. Reporter identities are not shown." />
      {reports.length === 0 ? <EmptyState title="No reports" /> : (
        <ul className="grid gap-4">
          {reports.map((r) => (
            <li key={r.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-center gap-2"><Badge tone={r.reason === "unsafe" ? "warn" : "plum"}>{r.reason}</Badge><Badge>{r.status}</Badge><span className="text-xs text-muted">{r.created_at.toLocaleString("en-GB")}</span></div>
              <p className="mt-2 font-medium">{r.lesson_id ? <Link href={`/admin/content/${r.lesson_id}`} className="underline">{r.title}</Link> : "General"}</p>
              {r.details && <p className="mt-1 text-sm text-muted">{r.details}</p>}
              <form action={updateReportAction} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={r.id} />
                <select name="status" defaultValue={r.status} aria-label="Status" className="min-h-11 rounded-xl border border-line px-3"><option value="open">Open</option><option value="triaged">Triaged</option><option value="resolved">Resolved</option><option value="dismissed">Dismissed</option></select>
                <input name="resolution" placeholder="Resolution note" aria-label="Resolution note" className="min-h-11 flex-1 rounded-xl border border-line px-3" />
                <Button type="submit" variant="secondary">Update</Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
