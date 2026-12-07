import { requireSession } from "@/lib/auth/guards";
import { PageTitle } from "@/components/app/AppShell";
import { DeleteAccountForm } from "@/components/app/ProfileForms";
import { ButtonLink } from "@/components/ui/Button";

export default async function PartnerAccount() {
  const s = await requireSession();
  return (
    <>
      <PageTitle eyebrow="Account" title="Your partner account" intro={`Signed in as ${s.email}.`} />
      <div className="grid gap-6">
        <section className="rounded-[var(--radius-card)] border border-line bg-white p-6">
          <h2 className="text-2xl text-aubergine">Your data</h2>
          <div className="mt-4"><ButtonLink href="/api/account/export" variant="secondary" prefetch={false}>Download my data</ButtonLink></div>
        </section>
        <section className="rounded-[var(--radius-card)] border border-danger/30 bg-white p-6">
          <h2 className="text-2xl text-aubergine">Delete account</h2>
          <div className="mt-4"><DeleteAccountForm /></div>
        </section>
      </div>
    </>
  );
}
