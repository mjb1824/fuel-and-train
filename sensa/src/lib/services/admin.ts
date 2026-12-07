import "server-only";
import { getDb } from "@/lib/db";
import { audit } from "@/lib/audit";
import { assertCan } from "@/lib/rbac";
import type { AppRole } from "@/lib/types";
import type { Actor } from "./editorial";

/**
 * Administrative operations. Every function checks permissions itself, and none
 * reads from the private_health schema, progress records or viewing history of
 * an individual: administrators manage accounts, not intimate information.
 */

export interface AdminUserRow {
  id: string; email: string; displayName: string | null; createdAt: Date; roles: AppRole[]; subscriptionStatus: string | null; isDemo: boolean; deleted: boolean;
}

export async function listUsers(actor: Actor, search = ""): Promise<AdminUserRow[]> {
  assertCan(actor.roles, "users.view");
  const db = await getDb();
  const rows = await db.query<{ id: string; email: string; display_name: string | null; created_at: Date; roles: AppRole[] | null; sub: string | null; is_demo: boolean; deleted_at: Date | null }>(
    `select p.id, u.email, p.display_name, p.created_at, p.is_demo, p.deleted_at,
       (select array_agg(role::text) from public.user_roles r where r.user_id = p.id) as roles,
       (select s.status from public.subscriptions s where s.user_id = p.id order by s.updated_at desc limit 1) as sub
     from public.profiles p join auth.users u on u.id = p.id
     where ($1 = '' or u.email ilike '%' || $1 || '%' or p.display_name ilike '%' || $1 || '%')
     order by p.created_at desc limit 200`,
    [search],
  );
  if (search) await audit(actor.userId, "admin.user_search", undefined, { resultCount: rows.length });
  return rows.map((r) => ({ id: r.id, email: r.email, displayName: r.display_name, createdAt: r.created_at, roles: r.roles ?? [], subscriptionStatus: r.sub, isDemo: r.is_demo, deleted: Boolean(r.deleted_at) }));
}

const ASSIGNABLE: AppRole[] = ["super_admin", "content_editor", "clinical_reviewer", "expert_contributor", "customer_support"];

export async function setStaffRoles(actor: Actor, userId: string, roles: AppRole[]): Promise<void> {
  assertCan(actor.roles, "users.roles");
  const wanted = roles.filter((r) => ASSIGNABLE.includes(r));
  if (userId === actor.userId && !wanted.includes("super_admin")) throw new Error("You cannot remove your own super admin role.");
  const db = await getDb();
  await db.tx(async (q) => {
    await q.query("delete from public.user_roles where user_id = $1 and role = any($2::app_role[])", [userId, ASSIGNABLE]);
    for (const r of wanted) await q.query("insert into public.user_roles (user_id, role, granted_by) values ($1, $2, $3)", [userId, r, actor.userId]);
    await audit(actor.userId, "admin.set_roles", { type: "user", id: userId }, { roles: wanted }, q);
  });
}

// ---------------------------------------------------------------- plans & flags
export async function updatePlan(actor: Actor, id: string, input: { name: string; amountMinor: number; currency: string; active: boolean; description: string; stripePriceId: string | null; renewsAtMinor: number | null }): Promise<void> {
  assertCan(actor.roles, "plans.manage");
  const db = await getDb();
  await db.query(
    `update public.subscription_plans set name = $2, amount_minor = $3, currency = $4, active = $5, description = $6, stripe_price_id = $7,
       renews_at_minor = coalesce($8, renews_at_minor), updated_at = now() where id = $1`,
    [id, input.name, input.amountMinor, input.currency.toLowerCase(), input.active, input.description, input.stripePriceId, input.renewsAtMinor],
  );
  await audit(actor.userId, "admin.update_plan", { type: "plan", id }, { amountMinor: input.amountMinor, active: input.active });
}

export async function listFlags(): Promise<{ key: string; enabled: boolean; description: string }[]> {
  const db = await getDb();
  return db.query("select key, enabled, description from public.feature_flags order by key");
}

export async function isEnabled(key: string): Promise<boolean> {
  const db = await getDb();
  const [r] = await db.query<{ enabled: boolean }>("select enabled from public.feature_flags where key = $1", [key]);
  return r?.enabled ?? false;
}

export async function setFlag(actor: Actor, key: string, enabled: boolean): Promise<void> {
  assertCan(actor.roles, "flags.manage");
  const db = await getDb();
  await db.query("update public.feature_flags set enabled = $2, updated_by = $3, updated_at = now() where key = $1", [key, enabled, actor.userId]);
  await audit(actor.userId, "admin.set_flag", { type: "flag", id: key }, { enabled });
}

// ---------------------------------------------------------------- reports, support, privacy
export async function submitContentReport(reporterId: string | null, lessonId: string, reason: string, details: string): Promise<void> {
  const db = await getDb();
  await db.query("insert into public.content_reports (lesson_id, reporter_id, reason, details) values ($1, $2, $3, $4)", [lessonId, reporterId, reason, details]);
}

export async function listReports(actor: Actor) {
  assertCan(actor.roles, "reports.manage");
  const db = await getDb();
  return db.query<{ id: string; lesson_id: string | null; slug: string | null; title: string | null; reason: string; details: string; status: string; created_at: Date }>(
    `select r.id, r.lesson_id, l.slug, v.title, r.reason, r.details, r.status, r.created_at from public.content_reports r
     left join public.lessons l on l.id = r.lesson_id left join public.lesson_versions v on v.lesson_id = l.id and v.version = l.current_version
     order by (r.status = 'open') desc, r.created_at desc limit 200`,
  );
}

export async function updateReport(actor: Actor, id: string, status: string, resolution: string): Promise<void> {
  assertCan(actor.roles, "reports.manage");
  const db = await getDb();
  await db.query("update public.content_reports set status = $2, resolution = $3 where id = $1", [id, status, resolution || null]);
  await audit(actor.userId, "admin.update_report", { type: "content_report", id }, { status });
}

export async function submitSupportRequest(userId: string | null, email: string, topic: string, message: string): Promise<void> {
  const db = await getDb();
  await db.query("insert into public.support_requests (user_id, email, topic, message) values ($1, $2, $3, $4)", [userId, email, topic, message]);
}

export async function listSupport(actor: Actor) {
  assertCan(actor.roles, "support.manage");
  const db = await getDb();
  await audit(actor.userId, "admin.view_support_queue");
  return db.query<{ id: string; email: string; topic: string; message: string; status: string; created_at: Date }>(
    "select id, email, topic, message, status, created_at from public.support_requests order by (status <> 'closed') desc, created_at desc limit 200",
  );
}

export async function updateSupport(actor: Actor, id: string, status: string): Promise<void> {
  assertCan(actor.roles, "support.manage");
  const db = await getDb();
  await db.query("update public.support_requests set status = $2 where id = $1", [id, status]);
  await audit(actor.userId, "admin.update_support", { type: "support_request", id }, { status });
}

export async function listPrivacyRequests(actor: Actor) {
  assertCan(actor.roles, "privacy.manage");
  const db = await getDb();
  return db.query<{ id: string; kind: string; status: string; created_at: Date; completed_at: Date | null }>(
    "select id, kind, status, created_at, completed_at from public.privacy_requests order by created_at desc limit 200",
  );
}

export async function listAudit(actor: Actor) {
  assertCan(actor.roles, "audit.view");
  const db = await getDb();
  return db.query<{ id: number; actor: string | null; action: string; target_type: string | null; target_id: string | null; meta: unknown; created_at: Date }>(
    `select a.id, coalesce(p.display_name, u.email) as actor, a.action, a.target_type, a.target_id, a.meta, a.created_at
     from public.audit_logs a left join public.profiles p on p.id = a.actor_id left join auth.users u on u.id = a.actor_id
     order by a.created_at desc limit 300`,
  );
}

// ---------------------------------------------------------------- experts
export interface ExpertRow {
  id: string; slug: string; name: string; title: string; specialty: string; country: string | null; bio: string; website: string | null;
  disclosures: string; isPlaceholder: boolean; published: boolean; profileUserId: string | null; theme: string;
  credentials: { id: string; label: string; verified: boolean }[]; publications: string[];
}

export async function listExperts(opts: { includeUnpublished?: boolean } = {}): Promise<ExpertRow[]> {
  const db = await getDb();
  const rows = await db.query<{
    id: string; slug: string; name: string; title: string; specialty: string; country: string | null; bio: string; website: string | null; disclosures: string;
    is_placeholder: boolean; published: boolean; profile_user_id: string | null; photo_url: string | null; publications: string[];
    credentials: { id: string; label: string; verified: boolean }[] | null;
  }>(
    `select e.*, (select json_agg(json_build_object('id', c.id, 'label', c.label, 'verified', c.verified) order by c.created_at)
       from public.expert_credentials c where c.expert_id = e.id) as credentials
     from public.experts e where $1 or e.published order by e.created_at`,
    [Boolean(opts.includeUnpublished)],
  );
  return rows.map((r) => ({
    id: r.id, slug: r.slug, name: r.name, title: r.title, specialty: r.specialty, country: r.country, bio: r.bio, website: r.website,
    disclosures: r.disclosures, isPlaceholder: r.is_placeholder, published: r.published, profileUserId: r.profile_user_id,
    theme: themeFor(r.slug), credentials: r.credentials ?? [], publications: r.publications ?? [],
  }));
}

export async function getExpert(slug: string): Promise<ExpertRow | null> {
  return (await listExperts()).find((e) => e.slug === slug) ?? null;
}

export async function updateExpert(actor: Actor, id: string, input: { name: string; title: string; specialty: string; country: string; bio: string; website: string; disclosures: string; isPlaceholder: boolean; published: boolean }): Promise<void> {
  assertCan(actor.roles, "experts.manage");
  if (!input.isPlaceholder) assertCan(actor.roles, "experts.verify");
  const db = await getDb();
  await db.query(
    `update public.experts set name = $2, title = $3, specialty = $4, country = $5, bio = $6, website = nullif($7, ''), disclosures = $8,
       is_placeholder = $9, published = $10 where id = $1`,
    [id, input.name, input.title, input.specialty, input.country, input.bio, input.website, input.disclosures, input.isPlaceholder, input.published],
  );
  await audit(actor.userId, "admin.update_expert", { type: "expert", id }, { published: input.published, isPlaceholder: input.isPlaceholder });
}

export async function addCredential(actor: Actor, expertId: string, label: string): Promise<void> {
  assertCan(actor.roles, "experts.manage");
  const db = await getDb();
  await db.query("insert into public.expert_credentials (expert_id, label) values ($1, $2)", [expertId, label]);
  await audit(actor.userId, "admin.add_credential", { type: "expert", id: expertId });
}

/** Only super admins can mark a credential verified, after checking the issuing register. */
export async function setCredentialVerified(actor: Actor, credentialId: string, verified: boolean): Promise<void> {
  assertCan(actor.roles, "experts.verify");
  const db = await getDb();
  await db.query("update public.expert_credentials set verified = $2, verified_at = case when $2 then now() end, verified_by = case when $2 then $3::uuid end where id = $1", [credentialId, verified, actor.userId]);
  await audit(actor.userId, "admin.verify_credential", { type: "credential", id: credentialId }, { verified });
}

// ---------------------------------------------------------------- emails
export async function listEmailTemplates(actor: Actor) {
  assertCan(actor.roles, "emails.manage");
  const db = await getDb();
  return db.query<{ key: string; subject: string; body: string }>("select key, subject, body from public.email_templates order by key");
}

export async function updateEmailTemplate(actor: Actor, key: string, subject: string, body: string): Promise<void> {
  assertCan(actor.roles, "emails.manage");
  const db = await getDb();
  await db.query("update public.email_templates set subject = $2, body = $3, updated_at = now() where key = $1", [key, subject, body]);
  await audit(actor.userId, "admin.update_email_template", { type: "email_template", id: key });
}

export async function listOutbox(actor: Actor) {
  assertCan(actor.roles, "emails.manage");
  const db = await getDb();
  return db.query<{ id: string; to_email: string; template_key: string; subject: string; body: string; provider: string; created_at: Date }>(
    "select * from public.email_outbox order by created_at desc limit 50",
  );
}

// ---------------------------------------------------------------- translations
export async function listTranslations(actor: Actor) {
  assertCan(actor.roles, "translations.manage");
  const db = await getDb();
  return db.query<{ id: string; entity_type: string; entity_id: string; locale: string; field: string; status: string; machine_translated: boolean }>(
    "select id, entity_type, entity_id, locale, field, status, machine_translated from public.translations order by created_at desc limit 200",
  );
}

// ---------------------------------------------------------------- business analytics (aggregate only)
export async function businessMetrics(actor: Actor) {
  assertCan(actor.roles, "analytics.view");
  const db = await getDb();
  const [counts] = await db.query<{
    users: number; registrations_30d: number; active_subs: number; annual_subs: number; monthly_subs: number; canceled_30d: number;
    renewing: number; refunds: number; payments: number; onboarded: number;
  }>(
    `select
       (select count(*)::int from public.profiles where deleted_at is null) as users,
       (select count(*)::int from public.profiles where created_at > now() - interval '30 days') as registrations_30d,
       (select count(*)::int from public.subscriptions where status in ('active','trialing')) as active_subs,
       (select count(*)::int from public.subscriptions s join public.subscription_plans p on p.id = s.plan_id where s.status in ('active','trialing') and p.interval = 'year') as annual_subs,
       (select count(*)::int from public.subscriptions s join public.subscription_plans p on p.id = s.plan_id where s.status in ('active','trialing') and p.interval = 'month') as monthly_subs,
       (select count(*)::int from public.subscriptions where status = 'canceled' and updated_at > now() - interval '30 days') as canceled_30d,
       (select count(*)::int from public.subscriptions where status = 'active' and not cancel_at_period_end) as renewing,
       (select count(*)::int from public.payments where status = 'refunded') as refunds,
       (select count(*)::int from public.payments) as payments,
       (select count(*)::int from public.profiles where onboarding_completed_at is not null) as onboarded`,
  );
  const [mrr] = await db.query<{ mrr: number }>(
    `select coalesce(sum(case when p.interval = 'month' then p.amount_minor when p.interval = 'year' then p.amount_minor / 12.0 else 0 end), 0)::float as mrr
     from public.subscriptions s join public.subscription_plans p on p.id = s.plan_id
     where s.status in ('active','trialing') and s.provider = 'stripe'`,
  );
  const events = await db.query<{ event: string; n: number }>(
    "select event, sum(count)::int as n from public.analytics_daily where day > current_date - 30 group by event",
  );
  const ev = (k: string) => events.find((e) => e.event === k)?.n ?? 0;
  const topPages = await db.query<{ dimension: string; n: number }>(
    "select dimension, sum(count)::int as n from public.analytics_daily where event = 'page_view' and day > current_date - 30 group by dimension order by n desc limit 8",
  );
  const [engagement] = await db.query<{ viewed: number; started: number; minutes: number }>(
    `select count(*) filter (where status = 'viewed')::int as viewed, count(*)::int as started, coalesce(sum(seconds_spent) / 60, 0)::int as minutes
     from public.progress_records`,
  );
  const [feedback] = await db.query<{ usefulness: number | null; accessibility: number | null; n: number }>(
    "select avg(usefulness)::float as usefulness, avg(accessibility)::float as accessibility, count(*)::int as n from public.feedback",
  );
  return {
    ...counts,
    mrrMinor: Math.round(mrr.mrr),
    arrMinor: Math.round(mrr.mrr * 12),
    churn30d: counts.active_subs + counts.canceled_30d > 0 ? counts.canceled_30d / (counts.active_subs + counts.canceled_30d) : 0,
    pageViews30d: ev("page_view"),
    registrationConversion: ev("page_view") ? ev("registration") / ev("page_view") : 0,
    checkoutStarted: ev("checkout_started"),
    checkoutCompleted: ev("checkout_completed"),
    freeToPaid: counts.users ? counts.active_subs / counts.users : 0,
    refundRate: counts.payments ? counts.refunds / counts.payments : 0,
    topPages,
    engagement,
    feedback,
  };
}

export async function submitFeedback(usefulness: number | null, accessibility: number | null, comment: string): Promise<void> {
  const db = await getDb();
  await db.query("insert into public.feedback (usefulness, accessibility, comment) values ($1, $2, $3)", [usefulness, accessibility, comment || null]);
}

const THEMES = ["lavender", "sage", "terracotta", "plum", "cream"];
export function themeFor(seed: string): string {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return THEMES[h % THEMES.length];
}
