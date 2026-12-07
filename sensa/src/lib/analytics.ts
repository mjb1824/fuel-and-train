import "server-only";
import { getDb } from "@/lib/db";

/**
 * Privacy-conscious, first-party analytics.
 *
 * - Anonymous daily counters only: no user ids, cookies, IPs, or device fingerprints.
 * - Only allowlisted events. Anything else is silently dropped.
 * - Page views are counted only for public marketing paths. Member, admin and
 *   lesson paths are never recorded, so viewing histories cannot reveal health conditions.
 * - No symptom selections, onboarding answers, check-ins, preferences or lesson ids.
 * - No third-party analytics, advertising pixels or session recording are installed.
 */
export const ALLOWED_EVENTS = [
  "page_view",
  "registration",
  "onboarding_completed",
  "onboarding_skipped",
  "checkout_started",
  "checkout_completed",
  "subscription_canceled",
  "partner_invited",
  "lesson_viewed",
] as const;
export type AnalyticsEvent = (typeof ALLOWED_EVENTS)[number];

const PUBLIC_PATH_PATTERNS: RegExp[] = [
  /^\/$/,
  /^\/(about|how-it-works|programs|experts|pricing|research|journal|faq|for-professionals|partner-resources|contact|learn)$/,
  /^\/legal\/[a-z-]+$/,
];

const DIMENSIONED_EVENTS: Partial<Record<AnalyticsEvent, (d: string) => string | null>> = {
  page_view: (d) => (PUBLIC_PATH_PATTERNS.some((re) => re.test(d)) ? d : null),
  checkout_started: (d) => (/^[a-z0-9-]{1,40}$/.test(d) ? d : null), // plan id
  checkout_completed: (d) => (/^[a-z0-9-]{1,40}$/.test(d) ? d : null),
};

/** Returns the sanitised event, or null if it must not be recorded. Exported for tests. */
export function sanitizeEvent(event: string, dimension?: string): { event: AnalyticsEvent; dimension: string } | null {
  if (!(ALLOWED_EVENTS as readonly string[]).includes(event)) return null;
  const e = event as AnalyticsEvent;
  const rule = DIMENSIONED_EVENTS[e];
  if (!dimension) return { event: e, dimension: "" };
  if (!rule) return { event: e, dimension: "" };
  const clean = dimension.split(/[?#]/)[0];
  if (clean !== dimension && e === "page_view") return null;
  const d = rule(clean);
  if (d === null) return e === "page_view" ? null : { event: e, dimension: "" };
  return { event: e, dimension: d };
}

export async function track(event: AnalyticsEvent, dimension?: string): Promise<void> {
  const clean = sanitizeEvent(event, dimension);
  if (!clean) return;
  try {
    const db = await getDb();
    await db.query(
      `insert into public.analytics_daily (day, event, dimension, count) values (current_date, $1, $2, 1)
       on conflict (day, event, dimension) do update set count = public.analytics_daily.count + 1`,
      [clean.event, clean.dimension],
    );
  } catch {
    // Analytics must never break a user flow.
  }
}
