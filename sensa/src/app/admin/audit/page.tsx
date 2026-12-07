import { requirePermission } from "@/lib/auth/guards";
import { listAudit } from "@/lib/services/admin";
import { PageTitle } from "@/components/app/AppShell";

export default async function AuditPage() {
  const s = await requirePermission("audit.view");
  const rows = await listAudit({ userId: s.userId, roles: s.roles });
  return (
    <>
      <PageTitle eyebrow="Security" title="Audit log" intro="Append-only record of sensitive administrative operations. Entries cannot be edited or deleted." />
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Audit log</caption>
          <thead className="bg-cream text-xs uppercase text-muted"><tr><th className="p-3">When</th><th className="p-3">Who</th><th className="p-3">Action</th><th className="p-3">Target</th><th className="p-3">Details</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-line"><td className="whitespace-nowrap p-3">{r.created_at.toLocaleString("en-GB")}</td><td className="p-3">{r.actor ?? "deleted user"}</td><td className="p-3 font-mono text-xs">{r.action}</td><td className="p-3 text-muted">{r.target_type}{r.target_id ? `:${r.target_id.slice(0, 8)}` : ""}</td><td className="p-3 font-mono text-xs text-muted">{JSON.stringify(r.meta)}</td></tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
