import type { LessonView, Session } from "./types";

export type AccessDecision =
  | { allowed: true }
  | { allowed: false; reason: "sign_in" | "premium" | "partner_only" | "unavailable" };

/**
 * Server-side entitlement check for a lesson's full content. Called by every
 * lesson page and media endpoint; the UI never decides access on its own.
 */
export function canAccessLesson(session: Session | null, lesson: LessonView): AccessDecision {
  if (lesson.status === "archived") return { allowed: false, reason: "unavailable" };
  if (lesson.channel === "journal") return { allowed: true };
  if (!session) return lesson.accessTier === "free" ? { allowed: true } : { allowed: false, reason: "sign_in" };

  const ownMembership = session.isPremium;
  const partnerOnly = !ownMembership && session.roles.includes("partner") && session.hasPartnerAccess;

  if (partnerOnly) {
    return lesson.partnerVisible ? { allowed: true } : { allowed: false, reason: "partner_only" };
  }
  if (lesson.accessTier === "free") return { allowed: true };
  return ownMembership ? { allowed: true } : { allowed: false, reason: "premium" };
}

/** Partners who only have partner access see only the Partner Academy. */
export function isPartnerOnly(session: Session | null): boolean {
  return Boolean(session && !session.isPremium && session.roles.includes("partner"));
}
