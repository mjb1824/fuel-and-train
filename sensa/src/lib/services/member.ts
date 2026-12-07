import "server-only";
import { asUser, getDb } from "@/lib/db";
import { listLessons } from "@/lib/services/content";
import { goalOptions, learningPrefOptions, timeOptions, SUGGESTION_EXCLUDED_FORMATS, SUGGESTION_EXCLUDED_RISKS } from "@/content/onboarding";
import type { LessonView } from "@/lib/types";

/** All member-owned data is read and written through asUser(), so row-level security applies. */

export const POLICY_VERSION = "2026-12-draft";
export type ConsentType = "terms" | "privacy" | "adult_confirmation" | "health_data" | "marketing_email" | "product_email" | "partner_share";

export async function recordConsent(userId: string, type: ConsentType, granted: boolean): Promise<void> {
  await asUser(userId, (q) =>
    q.query("insert into public.consent_records (user_id, consent_type, granted, policy_version) values ($1, $2, $3, $4)", [userId, type, granted, POLICY_VERSION]),
  );
}

export async function currentConsents(userId: string): Promise<Record<ConsentType, boolean>> {
  const rows = await asUser(userId, (q) =>
    q.query<{ consent_type: ConsentType; granted: boolean }>(
      "select distinct on (consent_type) consent_type, granted from public.consent_records where user_id = $1 order by consent_type, created_at desc",
      [userId],
    ),
  );
  const base: Record<ConsentType, boolean> = { terms: false, privacy: false, adult_confirmation: false, health_data: false, marketing_email: false, product_email: false, partner_share: false };
  for (const r of rows) base[r.consent_type] = r.granted;
  return base;
}

// ---------------------------------------------------------------- preferences & onboarding
export interface Preferences { learningPrefs: string[]; timePref: string | null; discreetNotifications: boolean }

export async function getPreferences(userId: string): Promise<Preferences> {
  const [r] = await asUser(userId, (q) =>
    q.query<{ learning_prefs: string[]; time_pref: string | null; discreet_notifications: boolean }>("select * from public.user_preferences where user_id = $1", [userId]),
  );
  return { learningPrefs: r?.learning_prefs ?? [], timePref: r?.time_pref ?? null, discreetNotifications: r?.discreet_notifications ?? true };
}

export async function savePreferences(userId: string, prefs: Partial<Preferences>): Promise<void> {
  const valid = new Set<string>(learningPrefOptions.map((o) => o.id));
  const learning = (prefs.learningPrefs ?? []).filter((p) => valid.has(p));
  const time = prefs.timePref && timeOptions.some((t) => t.id === prefs.timePref) ? prefs.timePref : null;
  await asUser(userId, (q) =>
    q.query(
      `insert into public.user_preferences (user_id, learning_prefs, time_pref, discreet_notifications, updated_at) values ($1, $2, $3, $4, now())
       on conflict (user_id) do update set learning_prefs = excluded.learning_prefs, time_pref = excluded.time_pref,
         discreet_notifications = excluded.discreet_notifications, updated_at = now()`,
      [userId, learning, time, prefs.discreetNotifications ?? true],
    ),
  );
}

export interface HealthInterests { goals: string[]; experience: string[] }

export async function getHealthInterests(userId: string): Promise<HealthInterests | null> {
  const [r] = await asUser(userId, (q) =>
    q.query<{ goals: string[]; experience: string[] }>("select goals, experience from private_health.onboarding_responses where user_id = $1", [userId]),
  );
  return r ? { goals: r.goals, experience: r.experience } : null;
}

/** Stores goals/experience only with explicit health-data consent. */
export async function saveHealthInterests(userId: string, data: HealthInterests): Promise<void> {
  const consents = await currentConsents(userId);
  if (!consents.health_data) throw new Error("Health-data consent is required to save these answers.");
  await asUser(userId, (q) =>
    q.query(
      `insert into private_health.onboarding_responses (user_id, goals, experience, updated_at) values ($1, $2, $3, now())
       on conflict (user_id) do update set goals = excluded.goals, experience = excluded.experience, updated_at = now()`,
      [userId, data.goals, data.experience],
    ),
  );
}

export async function markOnboardingComplete(userId: string): Promise<void> {
  await asUser(userId, (q) => q.query("update public.profiles set onboarding_completed_at = coalesce(onboarding_completed_at, now()) where id = $1", [userId]));
}

/** Withdraw health-data consent and erase every optional health record. */
export async function withdrawHealthConsent(userId: string): Promise<void> {
  await asUser(userId, async (q) => {
    await q.query("delete from private_health.onboarding_responses where user_id = $1", [userId]);
    await q.query("delete from private_health.checkins where user_id = $1", [userId]);
    await q.query("delete from private_health.body_map_entries where user_id = $1", [userId]);
    await q.query("insert into public.consent_records (user_id, consent_type, granted, policy_version) values ($1, 'health_data', false, $2)", [userId, POLICY_VERSION]);
  });
  const db = await getDb();
  await db.query("insert into public.privacy_requests (user_id, kind, status, completed_at) values ($1, 'withdraw_health_consent', 'completed', now())", [userId]);
}

/**
 * Suggested learning collection from explicit interests only. It never infers a
 * diagnosis and never suggests internal techniques, dilator use or exercise demos.
 */
export function suggestCollections(goals: string[]): string[] {
  const ids = new Set<string>();
  for (const g of goals) goalOptions.find((o) => o.id === g)?.collections.forEach((c) => ids.add(c));
  if (ids.size === 0) ["understand", "breathe-relax"].forEach((c) => ids.add(c));
  return [...ids];
}

export function filterSuggestable(lessons: LessonView[]): LessonView[] {
  return lessons.filter(
    (l) => !l.riskCategories.some((r) => SUGGESTION_EXCLUDED_RISKS.includes(r)) && !SUGGESTION_EXCLUDED_FORMATS.includes(l.format) && !l.hasPrerequisites,
  );
}

export async function suggestedLessons(goals: string[], timePref: string | null, limit = 6): Promise<LessonView[]> {
  const max = timeOptions.find((t) => t.id === timePref)?.maxMinutes ?? 60;
  const collections = suggestCollections(goals);
  const out: LessonView[] = [];
  for (const c of collections) {
    const lessons = filterSuggestable(await listLessons({ collectionId: c, maxMinutes: Math.max(max, 5) }));
    out.push(...lessons.slice(0, 2));
  }
  return out.slice(0, limit);
}

// ---------------------------------------------------------------- progress & saved
export interface ProgressRecord { lessonId: string; status: "started" | "viewed"; positionSec: number; secondsSpent: number; updatedAt: Date }

export async function getProgress(userId: string): Promise<ProgressRecord[]> {
  const rows = await asUser(userId, (q) =>
    q.query<{ lesson_id: string; status: "started" | "viewed"; position_sec: number; seconds_spent: number; updated_at: Date }>(
      "select lesson_id, status, position_sec, seconds_spent, updated_at from public.progress_records where user_id = $1 order by updated_at desc",
      [userId],
    ),
  );
  return rows.map((r) => ({ lessonId: r.lesson_id, status: r.status, positionSec: r.position_sec, secondsSpent: r.seconds_spent, updatedAt: r.updated_at }));
}

export async function recordProgress(userId: string, lessonId: string, opts: { positionSec?: number; addSeconds?: number; markViewed?: boolean }): Promise<void> {
  const add = Math.max(0, Math.min(opts.addSeconds ?? 0, 600));
  await asUser(userId, (q) =>
    q.query(
      `insert into public.progress_records (user_id, lesson_id, status, position_sec, seconds_spent, completed_at, updated_at)
       values ($1, $2, $3, $4, $5, case when $3 = 'viewed' then now() end, now())
       on conflict (user_id, lesson_id) do update set
         status = case when progress_records.status = 'viewed' or excluded.status = 'viewed' then 'viewed' else 'started' end,
         position_sec = excluded.position_sec,
         seconds_spent = progress_records.seconds_spent + excluded.seconds_spent,
         completed_at = coalesce(progress_records.completed_at, excluded.completed_at),
         updated_at = now()`,
      [userId, lessonId, opts.markViewed ? "viewed" : "started", Math.max(0, Math.floor(opts.positionSec ?? 0)), add],
    ),
  );
}

export async function clearHistory(userId: string): Promise<void> {
  await asUser(userId, (q) => q.query("delete from public.progress_records where user_id = $1", [userId]));
}

export async function listSaved(userId: string): Promise<string[]> {
  const rows = await asUser(userId, (q) => q.query<{ lesson_id: string }>("select lesson_id from public.saved_lessons where user_id = $1 order by created_at desc", [userId]));
  return rows.map((r) => r.lesson_id);
}

export async function setSaved(userId: string, lessonId: string, saved: boolean): Promise<void> {
  await asUser(userId, (q) =>
    saved
      ? q.query("insert into public.saved_lessons (user_id, lesson_id) values ($1, $2) on conflict do nothing", [userId, lessonId])
      : q.query("delete from public.saved_lessons where user_id = $1 and lesson_id = $2", [userId, lessonId]),
  );
}

// ---------------------------------------------------------------- routines
export interface Routine { id: string; name: string; timeOfDay: string; lessonIds: string[] }

export async function listRoutines(userId: string): Promise<Routine[]> {
  const rows = await asUser(userId, (q) =>
    q.query<{ id: string; name: string; time_of_day: string; lesson_ids: string[] | null }>(
      `select r.id, r.name, r.time_of_day,
         (select array_agg(i.lesson_id order by i.sort_order) from public.routine_items i where i.routine_id = r.id) as lesson_ids
       from public.routines r where r.user_id = $1 order by r.created_at`,
      [userId],
    ),
  );
  return rows.map((r) => ({ id: r.id, name: r.name, timeOfDay: r.time_of_day, lessonIds: r.lesson_ids ?? [] }));
}

export async function createRoutine(userId: string, name: string, timeOfDay: string): Promise<string> {
  const [r] = await asUser(userId, (q) =>
    q.query<{ id: string }>("insert into public.routines (user_id, name, time_of_day) values ($1, $2, $3) returning id", [userId, name, timeOfDay]),
  );
  return r.id;
}

export async function deleteRoutine(userId: string, routineId: string): Promise<void> {
  await asUser(userId, (q) => q.query("delete from public.routines where id = $1 and user_id = $2", [routineId, userId]));
}

export async function addToRoutine(userId: string, routineId: string, lessonId: string): Promise<void> {
  await asUser(userId, (q) =>
    q.query(
      `insert into public.routine_items (routine_id, lesson_id, sort_order)
       select $1, $2, coalesce(max(sort_order), 0) + 1 from public.routine_items where routine_id = $1
       on conflict do nothing`,
      [routineId, lessonId],
    ),
  );
}

export async function removeFromRoutine(userId: string, routineId: string, lessonId: string): Promise<void> {
  await asUser(userId, (q) => q.query("delete from public.routine_items where routine_id = $1 and lesson_id = $2", [routineId, lessonId]));
}

// ---------------------------------------------------------------- check-ins (optional, health data)
export interface CheckIn { id: string; createdAt: Date; wellbeing: number | null; comfort: number | null; confidence: number | null; stress: number | null; familiarity: number | null; note: string | null }

export async function saveCheckIn(userId: string, data: Omit<CheckIn, "id" | "createdAt">): Promise<void> {
  const consents = await currentConsents(userId);
  if (!consents.health_data) throw new Error("Health-data consent is required for check-ins.");
  await asUser(userId, (q) =>
    q.query(
      "insert into private_health.checkins (user_id, wellbeing, comfort, confidence, stress, familiarity, note) values ($1, $2, $3, $4, $5, $6, $7)",
      [userId, data.wellbeing, data.comfort, data.confidence, data.stress, data.familiarity, data.note || null],
    ),
  );
}

export async function listCheckIns(userId: string, limit = 30): Promise<CheckIn[]> {
  const rows = await asUser(userId, (q) =>
    q.query<{ id: string; created_at: Date; wellbeing: number | null; comfort: number | null; confidence: number | null; stress: number | null; familiarity: number | null; note: string | null }>(
      "select * from private_health.checkins where user_id = $1 order by created_at desc limit $2",
      [userId, limit],
    ),
  );
  return rows.map((r) => ({ id: r.id, createdAt: r.created_at, wellbeing: r.wellbeing, comfort: r.comfort, confidence: r.confidence, stress: r.stress, familiarity: r.familiarity, note: r.note }));
}

export async function deleteCheckIn(userId: string, id: string): Promise<void> {
  await asUser(userId, (q) => q.query("delete from private_health.checkins where id = $1 and user_id = $2", [id, userId]));
}

// ---------------------------------------------------------------- profile, export, deletion
export async function updateDisplayName(userId: string, name: string): Promise<void> {
  await asUser(userId, (q) => q.query("update public.profiles set display_name = $2 where id = $1", [userId, name.trim().slice(0, 60) || null]));
}

/** Everything SENSA stores about the user, as JSON (data portability). */
export async function exportUserData(userId: string): Promise<Record<string, unknown>> {
  const data = await asUser(userId, async (q) => ({
    profile: (await q.query("select id, display_name, locale, created_at, onboarding_completed_at from public.profiles where id = $1", [userId]))[0],
    roles: await q.query("select role, created_at from public.user_roles where user_id = $1", [userId]),
    consents: await q.query("select consent_type, granted, policy_version, created_at from public.consent_records where user_id = $1 order by created_at", [userId]),
    preferences: (await q.query("select learning_prefs, time_pref, discreet_notifications from public.user_preferences where user_id = $1", [userId]))[0] ?? null,
    healthInterests: (await q.query("select goals, experience, updated_at from private_health.onboarding_responses where user_id = $1", [userId]))[0] ?? null,
    checkIns: await q.query("select wellbeing, comfort, confidence, stress, familiarity, note, created_at from private_health.checkins where user_id = $1", [userId]),
    progress: await q.query("select p.lesson_id, l.slug, p.status, p.seconds_spent, p.updated_at from public.progress_records p left join public.lessons l on l.id = p.lesson_id where p.user_id = $1", [userId]),
    saved: await q.query("select s.lesson_id, l.slug, s.created_at from public.saved_lessons s left join public.lessons l on l.id = s.lesson_id where s.user_id = $1", [userId]),
    routines: await q.query("select r.name, r.time_of_day, (select array_agg(i.lesson_id) from public.routine_items i where i.routine_id = r.id) as lesson_ids from public.routines r where r.user_id = $1", [userId]),
    subscriptions: await q.query("select plan_id, status, current_period_end, cancel_at_period_end, created_at from public.subscriptions where user_id = $1", [userId]),
    partnerInvitations: await q.query("select invitee_email, status, created_at from public.partner_invitations where inviter_id = $1", [userId]),
    supportRequests: await q.query("select topic, message, status, created_at from public.support_requests where user_id = $1", [userId]),
  }));
  const db = await getDb();
  await db.query("insert into public.privacy_requests (user_id, kind, status, completed_at) values ($1, 'export', 'completed', now())", [userId]);
  return { exportedAt: new Date().toISOString(), ...data };
}

/**
 * Permanently delete the account. Removing the auth user cascades to every
 * profile-linked table, including private health data. Billing records keep
 * no link to the person (user_id set null) where retention is legally required.
 */
export async function deleteAccount(userId: string): Promise<void> {
  const db = await getDb();
  await db.tx(async (q) => {
    await q.query("insert into public.privacy_requests (user_id, kind, status, completed_at) values (null, 'delete', 'completed', now())");
    await q.query("update public.partner_invitations set status = 'revoked', revoked_at = now() where inviter_id = $1 or partner_user_id = $1", [userId]);
    await q.query("delete from auth.users where id = $1", [userId]);
  });
}
