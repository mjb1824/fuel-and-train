import { requirePermission } from "@/lib/auth/guards";
import { listSupport } from "@/lib/services/admin";
import { updateSupportAction } from "@/app/actions/admin";
import { PageTitle } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Card";

export default async function SupportAdmin() {
  const s = await requirePermission("support.manage");
  const items = await listSupport({ userId: s.userId, roles: s.roles });
  return (
    <>
      <PageTitle eyebrow="Support" title="Support requests" />
      {items.length === 0 ? <EmptyState title="Inbox zero" /> : (
        <ul className="grid gap-3">{items.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-center gap-2"><Badge tone="plum">{r.topic}</Badge><Badge>{r.status}</Badge><span className="text-sm">{r.email}</span><span className="text-xs text-muted">{r.created_at.toLocaleString("en-GB")}</span></div>
            <p className="mt-2 whitespace-pre-line text-sm">{r.message}</p>
            <form action={updateSupportAction} className="mt-3 flex gap-2"><input type="hidden" name="id" value={r.id} />
              <select name="status" defaultValue={r.status} aria-label="Status" className="min-h-11 rounded-xl border border-line px-3"><option value="open">Open</option><option value="in_progress">In progress</option><option value="closed">Closed</option></select>
              <Button type="submit" variant="secondary">Update</Button>
            </form>
          </li>
        ))}</ul>
      )}
    </>
  );
}
