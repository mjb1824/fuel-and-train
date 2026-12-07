import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/rbac";
import { listExperts } from "@/lib/services/admin";
import { updateExpertAction, addCredentialAction, verifyCredentialAction } from "@/app/actions/admin";
import { PageTitle } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

const input = "mt-1 block min-h-11 w-full rounded-xl border border-line px-3";

export default async function ExpertsAdmin() {
  const s = await requirePermission("experts.manage");
  const experts = await listExperts({ includeUnpublished: true });
  const canVerify = can(s.roles, "experts.verify");
  return (
    <>
      <PageTitle eyebrow="Experts" title="Expert profiles & credentials" intro="Only super admins can verify credentials or mark a profile as a real (non-placeholder) person, after checking the issuing professional register." />
      <ul className="grid gap-6">
        {experts.map((e) => (
          <li key={e.id} className="rounded-[var(--radius-card)] border border-line bg-white p-5">
            <div className="flex flex-wrap gap-2">{e.isPlaceholder && <Badge tone="warn">Placeholder</Badge>}<Badge>{e.published ? "Published" : "Hidden"}</Badge></div>
            <form action={updateExpertAction} className="mt-3 grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="id" value={e.id} />
              <label className="text-sm">Name<input name="name" defaultValue={e.name} className={input} /></label>
              <label className="text-sm">Title<input name="title" defaultValue={e.title} className={input} /></label>
              <label className="text-sm">Specialty<input name="specialty" defaultValue={e.specialty} className={input} /></label>
              <label className="text-sm">Country<input name="country" defaultValue={e.country ?? ""} className={input} /></label>
              <label className="text-sm sm:col-span-2">Biography<textarea name="bio" defaultValue={e.bio} className={`${input} min-h-24 py-2`} /></label>
              <label className="text-sm">Website<input name="website" defaultValue={e.website ?? ""} className={input} /></label>
              <label className="text-sm">Financial disclosures<input name="disclosures" defaultValue={e.disclosures} className={input} /></label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isPlaceholder" defaultChecked={e.isPlaceholder} disabled={!canVerify} className="size-4" />Placeholder profile{!canVerify && <input type="hidden" name="isPlaceholder" value={e.isPlaceholder ? "on" : ""} />}</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={e.published} className="size-4" />Published</label>
              <Button type="submit" variant="secondary" className="justify-self-start">Save profile</Button>
            </form>
            <div className="mt-4 border-t border-line pt-4">
              <h3 className="font-sans text-sm font-semibold">Credentials</h3>
              <ul className="mt-2 grid gap-1.5 text-sm">
                {e.credentials.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-2">{c.label} {c.verified ? <Badge tone="sage">Verified</Badge> : <Badge>Unverified</Badge>}
                    {canVerify && <form action={verifyCredentialAction}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="verified" value={c.verified ? "0" : "1"} /><button className="text-xs text-plum underline">{c.verified ? "Unverify" : "Mark verified"}</button></form>}
                  </li>
                ))}
              </ul>
              <form action={addCredentialAction} className="mt-2 flex gap-2"><input type="hidden" name="expertId" value={e.id} /><input name="label" aria-label="New credential" placeholder="Add credential" className="min-h-11 flex-1 rounded-xl border border-line px-3 text-sm" /><Button type="submit" variant="ghost">Add</Button></form>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
