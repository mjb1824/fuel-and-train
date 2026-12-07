import type { Metadata } from "next";
import { requirePermission } from "@/lib/auth/guards";
import { can, type Permission } from "@/lib/rbac";
import { AppShell } from "@/components/app/AppShell";
import type { NavItem } from "@/components/app/AppNav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · SENSA admin" }, robots: { index: false } };

const all: (NavItem & { perm: Permission })[] = [
  { href: "/admin", label: "Overview", icon: "progress", perm: "admin.access" },
  { href: "/admin/content", label: "Content", icon: "journey", perm: "content.view_drafts" },
  { href: "/admin/reports", label: "Content reports", icon: "saved", perm: "reports.manage" },
  { href: "/admin/experts", label: "Experts", icon: "profile", perm: "experts.manage" },
  { href: "/admin/users", label: "Users & roles", icon: "profile", perm: "users.view" },
  { href: "/admin/plans", label: "Plans", icon: "routines", perm: "plans.manage" },
  { href: "/admin/flags", label: "Feature flags", icon: "admin", perm: "flags.manage" },
  { href: "/admin/support", label: "Support", icon: "explore", perm: "support.manage" },
  { href: "/admin/privacy", label: "Privacy requests", icon: "saved", perm: "privacy.manage" },
  { href: "/admin/emails", label: "Emails", icon: "routines", perm: "emails.manage" },
  { href: "/admin/audit", label: "Audit log", icon: "admin", perm: "audit.view" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await requirePermission("admin.access");
  const items = all.filter((i) => can(s.roles, i.perm));
  return <AppShell root="/admin" label="Administration" items={items.slice(0, 1)} extra={[...items.slice(1), { href: "/app", label: "Back to app", icon: "today" }]}>{children}</AppShell>;
}
