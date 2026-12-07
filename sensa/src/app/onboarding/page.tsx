import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { isPartnerOnly } from "@/lib/entitlements";
import { Logo } from "@/components/site/Logo";
import { OnboardingFlow } from "@/components/app/OnboardingFlow";

export const metadata: Metadata = { title: "Welcome", robots: { index: false } };

export default async function OnboardingPage() {
  const s = await getSession();
  if (!s) redirect("/signin");
  if (isPartnerOnly(s)) redirect("/partner");
  return (
    <div className="min-h-dvh bg-ivory">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-6"><Logo href="/app" /></header>
      <main id="main" className="mx-auto max-w-3xl px-5 pb-20">
        <OnboardingFlow name={s.displayName} />
      </main>
    </div>
  );
}
