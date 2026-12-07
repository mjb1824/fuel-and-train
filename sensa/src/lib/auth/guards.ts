import "server-only";
import { redirect, notFound } from "next/navigation";
import { getSession } from "./session";
import { can, type Permission } from "@/lib/rbac";
import type { Session } from "@/lib/types";

export async function requireSession(next?: string): Promise<Session> {
  const session = await getSession();
  if (!session) redirect(next ? `/signin?next=${encodeURIComponent(next)}` : "/signin");
  return session;
}

/** Staff areas return 404 (not 403) to avoid revealing structure to non-staff users. */
export async function requirePermission(permission: Permission): Promise<Session> {
  const session = await requireSession();
  if (!can(session.roles, permission)) notFound();
  return session;
}
