import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/guards";
import { AppShell } from "@/components/app/AppShell";

export const metadata: Metadata = { title: { default: "Expert portal", template: "%s · SENSA experts" }, robots: { index: false } };

export default async function ExpertLayout({ children }: { children: React.ReactNode }) {
  await requirePermission("expert.portal");
  return <AppShell root="/expert" label="Expert portal" items={[{ href: "/expert", label: "My work", icon: "journey" }, { href: "/expert/content/new", label: "New draft", icon: "routines" }]} extra={[{ href: "/app", label: "Back to app", icon: "today" }]}>{children}</AppShell>;
}
