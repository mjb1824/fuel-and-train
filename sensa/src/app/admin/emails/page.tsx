import { requirePermission } from "@/lib/auth/guards";
import { listEmailTemplates, listOutbox } from "@/lib/services/admin";
import { updateEmailTemplateAction } from "@/app/actions/admin";
import { env } from "@/lib/env";
import { PageTitle } from "@/components/app/AppShell";
import { Button } from "@/components/ui/Button";

export default async function EmailsPage() {
  const s = await requirePermission("emails.manage");
  const actor = { userId: s.userId, roles: s.roles };
  const [templates, outbox] = await Promise.all([listEmailTemplates(actor), listOutbox(actor)]);
  return (
    <>
      <PageTitle eyebrow="Email" title="Email templates" intro={<>Provider: <strong>{env.resendApiKey ? "Resend" : "development outbox (not sent)"}</strong>. Keep subjects discreet: never mention symptoms, conditions or sexual topics. Variables: {"{{brand}} {{name}} {{siteUrl}} {{plan}} {{date}} {{amount}} {{link}} {{inviter}}"}</>} />
      <ul className="grid gap-4">{templates.map((t) => (
        <li key={t.key} className="rounded-2xl border border-line bg-white p-5">
          <form action={updateEmailTemplateAction} className="grid gap-2">
            <input type="hidden" name="key" value={t.key} />
            <p className="font-mono text-sm text-plum">{t.key}</p>
            <label className="text-sm">Subject<input name="subject" defaultValue={t.subject} className="mt-1 block min-h-11 w-full rounded-xl border border-line px-3" /></label>
            <label className="text-sm">Body<textarea name="body" defaultValue={t.body} className="mt-1 block min-h-28 w-full rounded-xl border border-line px-3 py-2" /></label>
            <Button type="submit" variant="secondary" className="justify-self-start">Save</Button>
          </form>
        </li>
      ))}</ul>
      <h2 className="mt-12 text-3xl text-aubergine">Recent outbox</h2>
      <ul className="mt-4 grid gap-2 text-sm">{outbox.map((o) => <li key={o.id} className="rounded-xl border border-line bg-white p-3"><strong>{o.subject}</strong> → {o.to_email} <span className="text-muted">({o.template_key}, {o.provider}, {o.created_at.toLocaleString("en-GB")})</span></li>)}</ul>
    </>
  );
}
