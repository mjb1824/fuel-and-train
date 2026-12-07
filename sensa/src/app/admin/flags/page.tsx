import { requirePermission } from "@/lib/auth/guards";
import { listFlags } from "@/lib/services/admin";
import { setFlagAction } from "@/app/actions/admin";
import { PageTitle } from "@/components/app/AppShell";
import { Button } from "@/components/ui/Button";

export default async function FlagsPage() {
  await requirePermission("flags.manage");
  const flags = await listFlags();
  return (
    <>
      <PageTitle eyebrow="Configuration" title="Feature flags" intro="Phase 3 features (community, body map, interactive anatomy) must stay off until moderation, privacy and clinical validation are complete." />
      <ul className="grid gap-3">
        {flags.map((f) => (
          <li key={f.key} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
            <div><p className="font-medium"><code>{f.key}</code> <span className={f.enabled ? "text-success" : "text-muted"}>· {f.enabled ? "On" : "Off"}</span></p><p className="text-sm text-muted">{f.description}</p></div>
            <form action={setFlagAction}><input type="hidden" name="key" value={f.key} /><input type="hidden" name="enabled" value={f.enabled ? "0" : "1"} /><Button type="submit" variant={f.enabled ? "secondary" : "primary"}>{f.enabled ? "Turn off" : "Turn on"}</Button></form>
          </li>
        ))}
      </ul>
    </>
  );
}
