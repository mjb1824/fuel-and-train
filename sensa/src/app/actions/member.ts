"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import * as member from "@/lib/services/member";
import * as partners from "@/lib/services/partners";
import * as billing from "@/lib/services/billing";
import { submitContentReport, submitFeedback, isEnabled } from "@/lib/services/admin";
import { getLesson } from "@/lib/services/content";
import { canAccessLesson } from "@/lib/entitlements";
import { track } from "@/lib/analytics";
import { rateLimit } from "@/lib/rate-limit";
import { checkinSchema, emailSchema, reportSchema, firstError } from "@/lib/validation";
import { goalOptions, experienceOptions } from "@/content/onboarding";
import { signOut } from "@/lib/services/accounts";
import type { FormState } from "./auth";

async function session() {
  const s = await getSession();
  if (!s) redirect("/signin");
  return s;
}

// ---------------------------------------------------------------- onboarding
export type OnboardingResult = { suggestions: { slug: string; title: string; summary: string; durationMin: number; format: string }[]; saved: boolean } | { error: string } | undefined;

export async function completeOnboarding(_: OnboardingResult, form: FormData): Promise<OnboardingResult> {
  const s = await session();
  const goals = form.getAll("goals").map(String).filter((g) => goalOptions.some((o) => o.id === g));
  const experience = form.getAll("experience").map(String).filter((g) => experienceOptions.some((o) => o.id === g));
  const learningPrefs = form.getAll("learningPrefs").map(String);
  const timePref = String(form.get("timePref") ?? "") || null;
  const consent = form.get("healthConsent") === "on";

  await member.savePreferences(s.userId, { learningPrefs, timePref });
  let saved = false;
  if (consent && (goals.length || experience.length)) {
    await member.recordConsent(s.userId, "health_data", true);
    await member.saveHealthInterests(s.userId, { goals, experience });
    saved = true;
  }
  await member.markOnboardingComplete(s.userId);
  await track("onboarding_completed");
  const lessons = await member.suggestedLessons(goals, timePref);
  return { saved, suggestions: lessons.map((l) => ({ slug: l.slug, title: l.title, summary: l.summary, durationMin: l.durationMin, format: l.format })) };
}

export async function skipOnboarding(): Promise<void> {
  const s = await session();
  await member.markOnboardingComplete(s.userId);
  await track("onboarding_skipped");
  redirect("/app");
}

// ---------------------------------------------------------------- learning
export async function setSavedAction(lessonId: string, saved: boolean): Promise<void> {
  const s = await session();
  await member.setSaved(s.userId, lessonId, saved);
  revalidatePath("/app/saved");
}

export async function recordProgressAction(slug: string, positionSec: number, addSeconds: number, markViewed: boolean): Promise<void> {
  const s = await getSession();
  if (!s) return;
  const lesson = await getLesson(slug);
  if (!lesson || !canAccessLesson(s, lesson).allowed) return;
  await member.recordProgress(s.userId, lesson.id, { positionSec, addSeconds, markViewed });
  if (markViewed) await track("lesson_viewed");
}

export async function reportContentAction(_: FormState, form: FormData): Promise<FormState> {
  const s = await getSession();
  if (!(await rateLimit("report", 10))) return { error: "Too many reports. Please try again later." };
  const parsed = reportSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };
  await submitContentReport(s?.userId ?? null, parsed.data.lessonId, parsed.data.reason, parsed.data.details);
  return { success: "Thank you. Our editorial and clinical team will review your report." };
}

// ---------------------------------------------------------------- routines
export async function createRoutineAction(form: FormData): Promise<void> {
  const s = await session();
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const tod = String(form.get("timeOfDay") ?? "any");
  if (!name) return;
  await member.createRoutine(s.userId, name, ["morning", "afternoon", "evening", "any"].includes(tod) ? tod : "any");
  revalidatePath("/app/routines");
}

export async function deleteRoutineAction(form: FormData): Promise<void> {
  const s = await session();
  await member.deleteRoutine(s.userId, String(form.get("routineId")));
  revalidatePath("/app/routines");
}

export async function addToRoutineAction(form: FormData): Promise<void> {
  const s = await session();
  await member.addToRoutine(s.userId, String(form.get("routineId")), String(form.get("lessonId")));
  revalidatePath("/app/routines");
}

export async function removeFromRoutineAction(form: FormData): Promise<void> {
  const s = await session();
  await member.removeFromRoutine(s.userId, String(form.get("routineId")), String(form.get("lessonId")));
  revalidatePath("/app/routines");
}

// ---------------------------------------------------------------- check-in
export async function checkInAction(_: FormState, form: FormData): Promise<FormState> {
  const s = await session();
  if (!(await isEnabled("wellbeing_checkin"))) return { error: "Check-ins are not available right now." };
  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => v !== ""));
  const parsed = checkinSchema.safeParse(raw);
  if (!parsed.success) return { error: firstError(parsed.error) };
  if (form.get("consent") === "on") await member.recordConsent(s.userId, "health_data", true);
  const d = parsed.data;
  try {
    await member.saveCheckIn(s.userId, { wellbeing: d.wellbeing ?? null, comfort: d.comfort ?? null, confidence: d.confidence ?? null, stress: d.stress ?? null, familiarity: d.familiarity ?? null, note: d.note ?? null });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/app/progress");
  return { success: "Saved privately. Thank you for checking in with yourself." };
}

export async function deleteCheckInAction(form: FormData): Promise<void> {
  const s = await session();
  await member.deleteCheckIn(s.userId, String(form.get("id")));
  revalidatePath("/app/progress");
}

// ---------------------------------------------------------------- privacy & profile
export async function updateProfileAction(_: FormState, form: FormData): Promise<FormState> {
  const s = await session();
  await member.updateDisplayName(s.userId, String(form.get("displayName") ?? ""));
  await member.savePreferences(s.userId, {
    learningPrefs: form.getAll("learningPrefs").map(String),
    timePref: String(form.get("timePref") ?? "") || null,
    discreetNotifications: form.get("discreet") === "on",
  });
  await member.recordConsent(s.userId, "product_email", form.get("productEmail") === "on");
  revalidatePath("/app/profile");
  return { success: "Your preferences have been saved." };
}

export async function updateInterestsAction(_: FormState, form: FormData): Promise<FormState> {
  const s = await session();
  const goals = form.getAll("goals").map(String).filter((g) => goalOptions.some((o) => o.id === g));
  const experience = form.getAll("experience").map(String).filter((g) => experienceOptions.some((o) => o.id === g));
  try {
    await member.saveHealthInterests(s.userId, { goals, experience });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/app/profile/privacy");
  return { success: "Your interests have been updated." };
}

export async function grantHealthConsentAction(): Promise<void> {
  const s = await session();
  await member.recordConsent(s.userId, "health_data", true);
  revalidatePath("/app/profile/privacy");
}

export async function withdrawHealthConsentAction(): Promise<void> {
  const s = await session();
  await member.withdrawHealthConsent(s.userId);
  revalidatePath("/app/profile/privacy");
}

export async function clearHistoryAction(): Promise<void> {
  const s = await session();
  await member.clearHistory(s.userId);
  revalidatePath("/app");
}

export async function deleteAccountAction(_: FormState, form: FormData): Promise<FormState> {
  const s = await session();
  if (String(form.get("confirm") ?? "").trim().toUpperCase() !== "DELETE") return { error: 'Please type DELETE to confirm.' };
  const sub = await billing.getSubscription(s.userId);
  if (sub?.provider === "stripe" && sub.stripeSubscriptionId && ["active", "trialing", "past_due"].includes(sub.status) && !sub.cancelAtPeriodEnd) {
    return { error: "Please cancel your membership first, so you are not charged again. Then delete your account." };
  }
  await signOut(true);
  await member.deleteAccount(s.userId);
  redirect("/?deleted=1");
}

export async function signOutEverywhereAction(): Promise<void> {
  await signOut(true);
  redirect("/signin");
}

// ---------------------------------------------------------------- billing
export async function checkoutAction(form: FormData): Promise<void> {
  const s = await getSession();
  if (!s) redirect("/register");
  if (form.get("acknowledge") !== "on") redirect("/pricing?ack=required");
  let url: string;
  try {
    url = await billing.createCheckout(s.userId, s.email, String(form.get("planId")));
  } catch (e) {
    redirect(`/pricing?checkout=${e instanceof billing.BillingUnavailableError ? "unavailable" : "error"}`);
  }
  redirect(url);
}

export async function portalAction(): Promise<void> {
  const s = await session();
  redirect(await billing.createPortalSession(s.userId));
}

export async function cancelAction(form: FormData): Promise<void> {
  const s = await session();
  await billing.setCancelAtPeriodEnd(s.userId, form.get("resume") !== "1");
  revalidatePath("/app/profile/subscription");
}

// ---------------------------------------------------------------- partner
export async function invitePartnerAction(_: FormState, form: FormData): Promise<FormState> {
  const s = await session();
  const email = emailSchema.safeParse(form.get("email"));
  if (!email.success) return { error: firstError(email.error) };
  if (email.data === s.email) return { error: "Please use your partner's email address." };
  try {
    await partners.createInvitation(s.userId, email.data, form.get("shareName") === "on");
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/app/profile/partner");
  return { success: "Invitation sent. Your partner will receive a discreet email with a link." };
}

export async function revokePartnerAction(form: FormData): Promise<void> {
  const s = await session();
  await partners.revokeInvitation(s.userId, String(form.get("id")));
  revalidatePath("/app/profile/partner");
}

export async function feedbackAction(_: FormState, form: FormData): Promise<FormState> {
  if (!(await rateLimit("feedback", 5))) return { error: "Please try again later." };
  const n = (k: string) => { const v = Number(form.get(k)); return v >= 1 && v <= 5 ? v : null; };
  await submitFeedback(n("usefulness"), n("accessibility"), String(form.get("comment") ?? "").slice(0, 2000));
  return { success: "Thank you — your feedback is anonymous." };
}
