import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/guards";
import { isPartnerOnly } from "@/lib/entitlements";
import { can } from "@/lib/rbac";
import { STAFF_ROLES } from "@/lib/types";
import { AppShell } from "@/components/app/AppShell";
import type { NavItem } from "@/components/app/AppNav";

export const metadata: Metadata = { title: { default: "Your space", template: "%s · SENSA" }, robots: { index: false, follow: false } };

const items: NavItem[] = [
  { href: "/app", label: "Today", icon: "today" },
  { href: "/app/journey", label: "Journey", icon: "journey" },
  { href: "/app/explore", label: "Explore", icon: "explore" },
  { href: "/app/saved", label: "Saved", icon: "saved" },
  { href: "/app/profile", label: "Profile", icon: "profile" },
];

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSession("/app");
  if (isPartnerOnly(s)) redirect("/partner");
  const isStaff = s.roles.some((r) => STAFF_ROLES.includes(r));
  if (!s.onboardingCompleted && !isStaff) redirect("/onboarding");
  const extra: NavItem[] = [
    { href: "/app/routines", label: "Routines", icon: "routines" },
    { href: "/app/progress", label: "Progress & check-in", icon: "progress" },
  ];
  if (can(s.roles, "admin.access")) extra.push({ href: "/admin", label: "Admin", icon: "admin" });
  if (can(s.roles, "expert.portal")) extra.push({ href: "/expert", label: "Expert portal", icon: "admin" });
  return <AppShell items={items} extra={extra} root="/app">{children}</AppShell>;
}
