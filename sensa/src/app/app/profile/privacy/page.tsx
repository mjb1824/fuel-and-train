import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/guards";
import { currentConsents, getHealthInterests } from "@/lib/services/member";
import { grantHealthConsentAction, withdrawHealthConsentAction, clearHistoryAction } from "@/app/actions/member";
import { PageTitle } from "@/components/app/AppShell";
import { InterestsForm, DeleteAccountForm } from "@/components/app/ProfileForms";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export const metadata: Metadata = { title: "Privacy & data" };

export default async function PrivacyPage() {
  const s = await requireSession();
  const [consents, interests] = await Promise.all([currentConsents(s.userId), getHealthInterests(s.userId)]);
  return (
    <>
      <p className="text-sm"><Link href="/app/profile" className="text-plum underline">← Profile</Link></p>
      <PageTitle eyebrow="Privacy" title="Privacy & your data" intro="You are in control. Everything optional can be changed or erased here, at any time." />
      <section aria-labelledby="h-consent" className="rounded-[var(--radius-card)] border border-line bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="h-consent" className="text-3xl text-aubergine">Optional health-related information</h2>
          <Badge tone={consents.health_data ? "sage" : "neutral"}>{consents.health_data ? "Consent given" : "Not given"}</Badge>
        </div>
        <p className="mt-2 text-muted">With your consent, SENSA can store your chosen interests, experience and check-ins to personalise suggestions. This information is kept separately from your account, is never used for advertising or shared with partners or experts, and is not visible to our staff in the admin tools.</p>
        {consents.health_data ? (
          <>
            <div className="mt-6"><InterestsForm goals={interests?.goals ?? []} experience={interests?.experience ?? []} /></div>
            <form action={withdrawHealthConsentAction} className="mt-6 border-t border-line pt-6">
              <p className="mb-3 text-sm text-muted">Withdrawing consent immediately and permanently erases your saved interests and every check-in.</p>
              <Button type="submit" variant="danger">Withdraw consent and erase</Button>
            </form>
          </>
        ) : (
          <form action={grantHealthConsentAction} className="mt-6"><Button type="submit" variant="secondary">Give consent</Button></form>
        )}
      </section>

      <section aria-labelledby="h-history" className="mt-8 rounded-[var(--radius-card)] border border-line bg-white p-6">
        <h2 id="h-history" className="text-3xl text-aubergine">Viewing history</h2>
        <p className="mt-2 text-muted">Used for “continue” and progress. Never sent to analytics or advertising tools.</p>
        <form action={clearHistoryAction} className="mt-4"><Button type="submit" variant="secondary">Clear my viewing history</Button></form>
      </section>

      <section aria-labelledby="h-export" className="mt-8 rounded-[var(--radius-card)] border border-line bg-white p-6">
        <h2 id="h-export" className="text-3xl text-aubergine">Download your data</h2>
        <p className="mt-2 text-muted">A complete copy of everything SENSA stores about you, as a JSON file.</p>
        <div className="mt-4"><ButtonLink href="/api/account/export" variant="secondary" prefetch={false}>Download my data</ButtonLink></div>
      </section>

      <section aria-labelledby="h-delete" className="mt-8 rounded-[var(--radius-card)] border border-danger/30 bg-white p-6">
        <h2 id="h-delete" className="text-3xl text-aubergine">Delete your account</h2>
        <p className="mt-2 text-muted">Permanently deletes your account and all associated data, including any health-related information. Partner invitations are revoked. Payment records required by law are kept without a link to you.</p>
        <div className="mt-4"><DeleteAccountForm /></div>
      </section>
    </>
  );
}
