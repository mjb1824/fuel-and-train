import type { Metadata } from "next";
import { findInvitation, acceptInvitation } from "@/lib/services/partners";
import { getSession } from "@/lib/auth/session";
import { RegisterForm } from "@/components/site/AuthForms";
import { Button } from "@/components/ui/Button";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Invitation", robots: { index: false } };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = await findInvitation(token);
  if (!inv || inv.status !== "pending" || inv.expired) {
    return (<><h1 className="text-4xl text-aubergine">This invitation is no longer valid</h1><p className="mt-3 text-muted">It may have expired or been withdrawn. Ask the person who invited you to send a new one.</p></>);
  }
  const session = await getSession();
  async function accept() {
    "use server";
    const s = await getSession();
    if (!s) redirect("/signin");
    await acceptInvitation(token, s.userId);
    redirect("/partner");
  }
  return (
    <>
      <p className="eyebrow">Partner Academy</p>
      <h1 className="mt-2 text-5xl text-aubergine">{inv.inviterName ? `${inv.inviterName} has invited you` : "You have been invited"}</h1>
      <p className="mt-3 text-muted">You will get your own separate account with access to education for partners. You will not see any of the inviting person’s information, activity or answers.</p>
      <div className="mt-8">
        {session ? (
          <form action={accept}><Button type="submit">Accept invitation</Button></form>
        ) : (
          <RegisterForm invite={token} />
        )}
      </div>
    </>
  );
}
