import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/guards";
import { listInvitations } from "@/lib/services/partners";
import { isEnabled } from "@/lib/services/admin";
import { revokePartnerAction } from "@/app/actions/member";
import { PageTitle } from "@/components/app/AppShell";
import { InvitePartnerForm } from "@/components/app/ProfileForms";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export const metadata: Metadata = { title: "Partner access" };

export default async function PartnerSettingsPage() {
  const s = await requireSession();
  const [invites, enabled] = await Promise.all([listInvitations(s.userId), isEnabled("partner_access")]);
  return (
    <>
      <p className="text-sm"><Link href="/app/profile" className="text-plum underline">← Profile</Link></p>
      <PageTitle eyebrow="Partner access" title="Invite a partner" intro="Your partner gets their own account with access to the Partner Academy — education about pelvic pain, listening, boundaries and intimacy without pressure." />
      <section className="rounded-[var(--radius-card)] bg-sage-soft p-6 text-sm">
        <h2 className="font-sans text-base font-semibold">What your partner will never see</h2>
        <p className="mt-2">Your interests or experience, check-ins, viewing history, saved lessons, routines, progress, or anything you write. There is no setting that shares these.</p>
      </section>
      {!enabled ? <p className="mt-8 text-muted">Partner access is not available right now.</p> : !s.isPremium ? (
        <div className="mt-8"><p className="text-muted">Partner invitations are included with Premium.</p><div className="mt-4"><ButtonLink href="/pricing">See Premium</ButtonLink></div></div>
      ) : invites.length ? (
        <ul className="mt-8 grid gap-3">
          {invites.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-white p-5">
              <span><span className="font-medium">{i.inviteeEmail}</span> <Badge tone={i.status === "accepted" ? "sage" : "neutral"}>{i.status === "accepted" ? "Active" : "Pending"}</Badge></span>
              <form action={revokePartnerAction}><input type="hidden" name="id" value={i.id} /><Button variant="danger" type="submit">Revoke access</Button></form>
            </li>
          ))}
        </ul>
      ) : (
        <section className="mt-8 rounded-[var(--radius-card)] border border-line bg-white p-6"><InvitePartnerForm /></section>
      )}
    </>
  );
}
