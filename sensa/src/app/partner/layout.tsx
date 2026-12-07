import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/guards";
import { AppShell } from "@/components/app/AppShell";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: { default: "Partner Academy", template: "%s · SENSA" }, robots: { index: false } };

export default async function PartnerLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSession("/partner");
  if (!s.roles.includes("partner") && !s.isPremium) notFound();
  return (
    <AppShell root="/partner" label="Partner Academy" items={[{ href: "/partner", label: "Academy", icon: "explore" }, { href: "/partner/account", label: "Account", icon: "profile" }]}>
      {children}
    </AppShell>
  );
}
