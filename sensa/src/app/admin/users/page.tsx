import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/rbac";
import { listUsers } from "@/lib/services/admin";
import { setRolesAction, grantAction } from "@/app/actions/admin";
import { PageTitle } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

const STAFF = ["super_admin", "content_editor", "clinical_reviewer", "expert_contributor", "customer_support"] as const;

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const s = await requirePermission("users.view");
  const { q = "" } = await searchParams;
  const users = await listUsers({ userId: s.userId, roles: s.roles }, q.slice(0, 80));
  const canRoles = can(s.roles, "users.roles");
  const canGrant = can(s.roles, "subscriptions.grant");
  return (
    <>
      <PageTitle eyebrow="Accounts" title="Users & roles" intro="Account and membership information only. Health-related answers, check-ins and viewing history are not accessible from admin tools. Searches are audit-logged." />
      <form className="mb-6 flex gap-2"><label className="sr-only" htmlFor="q">Search by email or name</label><input id="q" name="q" defaultValue={q} placeholder="Search email or name" className="min-h-11 flex-1 rounded-full border border-line bg-white px-4" /><Button type="submit" variant="secondary">Search</Button></form>
      <ul className="grid gap-3">
        {users.map((u) => (
          <li key={u.id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{u.email}</span>{u.displayName && <span className="text-muted">· {u.displayName}</span>}
              {u.isDemo && <Badge tone="warn">Demo account</Badge>}
              <Badge tone={u.subscriptionStatus === "active" ? "sage" : "neutral"}>{u.subscriptionStatus ?? "free"}</Badge>
              {u.roles.map((r) => <Badge key={r} tone="plum">{r.replace("_", " ")}</Badge>)}
            </div>
            {canRoles && (
              <form action={setRolesAction} className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <input type="hidden" name="userId" value={u.id} />
                {STAFF.map((r) => <label key={r} className="flex items-center gap-1.5"><input type="checkbox" name="roles" value={r} defaultChecked={u.roles.includes(r)} className="size-4 accent-aubergine" />{r.replace("_", " ")}</label>)}
                <Button type="submit" variant="ghost">Save roles</Button>
              </form>
            )}
            {canGrant && (
              <div className="mt-2 flex gap-2">
                <form action={grantAction}><input type="hidden" name="userId" value={u.id} /><input type="hidden" name="months" value="12" /><Button type="submit" variant="ghost">Grant 12 months complimentary</Button></form>
                <form action={grantAction}><input type="hidden" name="userId" value={u.id} /><input type="hidden" name="revoke" value="1" /><Button type="submit" variant="ghost">Revoke complimentary</Button></form>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
