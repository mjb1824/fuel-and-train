import { requirePermission } from "@/lib/auth/guards";
import { listPrivacyRequests } from "@/lib/services/admin";
import { PageTitle } from "@/components/app/AppShell";

export default async function PrivacyAdmin() {
  const s = await requirePermission("privacy.manage");
  const rows = await listPrivacyRequests({ userId: s.userId, roles: s.roles });
  return (
    <>
      <PageTitle eyebrow="Privacy" title="Privacy requests" intro="Export, deletion and consent-withdrawal requests are self-service and complete immediately; this log records that they happened. Requests received by email should be verified and handled within the statutory deadline." />
      <table className="w-full rounded-2xl border border-line bg-white text-sm">
        <caption className="sr-only">Privacy requests</caption>
        <thead className="bg-cream text-left text-xs uppercase text-muted"><tr><th className="p-3">Type</th><th className="p-3">Status</th><th className="p-3">Received</th><th className="p-3">Completed</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-line"><td className="p-3">{r.kind.replace(/_/g, " ")}</td><td className="p-3">{r.status}</td><td className="p-3">{r.created_at.toLocaleString("en-GB")}</td><td className="p-3">{r.completed_at?.toLocaleString("en-GB") ?? "—"}</td></tr>)}</tbody>
      </table>
    </>
  );
}
