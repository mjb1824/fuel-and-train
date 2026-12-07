import "server-only";
import { getDb, type Queryable } from "@/lib/db";
import { audit } from "@/lib/audit";
import { assertCan, can, ForbiddenError } from "@/lib/rbac";
import { allowedActions, requiresClinicalReview, REVIEW_INTERVAL_MONTHS, type GovernedItem, type WorkflowAction } from "@/lib/governance";
import type { AppRole, ContentFormat, WorkflowStatus } from "@/lib/types";
import type { LessonEditInput } from "@/lib/validation";

export interface Actor { userId: string; roles: AppRole[] }

export interface EditorialLesson extends GovernedItem {
  id: string; slug: string; channel: string; title: string; summary: string; format: ContentFormat; durationMin: number;
  collectionId: string | null; difficulty: string; accessTier: string; isGentle: boolean; partnerVisible: boolean;
  intendedAudience: string; isPlaceholder: boolean; expertId: string | null; expertName: string | null;
  updatedAt: Date; lastReviewedAt: Date | null; nextReviewAt: Date | null;
  objectives: string[]; precautions: string[]; prerequisites: string[]; takeaways: string[]; body: string; transcript: string;
  openAssignment: { reviewerId: string; reviewerName: string } | null;
}

const baseSelect = `
  select l.id, l.slug, l.channel, v.title, v.summary, l.format, l.duration_min, l.collection_id, l.difficulty, l.access_tier,
    l.is_gentle, l.partner_visible, l.requires_clinical_review, l.risk_categories, l.intended_audience, l.is_placeholder,
    l.status, l.current_version, l.published_version, l.author_id, l.expert_id, e.name as expert_name, l.updated_at,
    l.last_reviewed_at, l.next_review_at, v.objectives, v.precautions, v.prerequisites, v.takeaways, v.body, v.transcript,
    (select json_build_object('reviewerId', a.reviewer_id, 'reviewerName', coalesce(p.display_name, 'Reviewer'))
       from public.review_assignments a join public.profiles p on p.id = a.reviewer_id
       where a.lesson_id = l.id and a.status = 'open' order by a.created_at desc limit 1) as open_assignment
  from public.lessons l
  join public.lesson_versions v on v.lesson_id = l.id and v.version = l.current_version
  left join public.experts e on e.id = l.expert_id`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function map(r: any): EditorialLesson {
  return {
    id: r.id, slug: r.slug, channel: r.channel, title: r.title, summary: r.summary, format: r.format, durationMin: r.duration_min,
    collectionId: r.collection_id, difficulty: r.difficulty, accessTier: r.access_tier, isGentle: r.is_gentle,
    partnerVisible: r.partner_visible, requiresClinicalReview: r.requires_clinical_review, riskCategories: r.risk_categories,
    intendedAudience: r.intended_audience, isPlaceholder: r.is_placeholder, status: r.status, currentVersion: r.current_version,
    publishedVersion: r.published_version, authorId: r.author_id, expertId: r.expert_id, expertName: r.expert_name,
    updatedAt: r.updated_at, lastReviewedAt: r.last_reviewed_at, nextReviewAt: r.next_review_at, objectives: r.objectives,
    precautions: r.precautions, prerequisites: r.prerequisites, takeaways: r.takeaways, body: r.body, transcript: r.transcript,
    openAssignment: r.open_assignment ?? null,
  };
}

export async function listEditorial(actor: Actor, filter: { status?: WorkflowStatus; assignedToMe?: boolean; mine?: boolean; reviewDue?: boolean } = {}) {
  assertCan(actor.roles, "content.view_drafts");
  const db = await getDb();
  const conds = ["true"];
  const params: unknown[] = [];
  if (filter.status) { params.push(filter.status); conds.push(`l.status = $${params.length}`); }
  if (filter.mine) { params.push(actor.userId); conds.push(`l.author_id = $${params.length}`); }
  if (filter.assignedToMe) {
    params.push(actor.userId);
    conds.push(`exists (select 1 from public.review_assignments a where a.lesson_id = l.id and a.status = 'open' and a.reviewer_id = $${params.length})`);
  }
  if (filter.reviewDue) conds.push("l.published_version is not null and l.next_review_at < now() + interval '30 days'");
  // Expert contributors without editor rights see only their own drafts and their assignments.
  if (!can(actor.roles, "content.publish") && !can(actor.roles, "content.review")) {
    params.push(actor.userId);
    conds.push(`l.author_id = $${params.length}`);
  }
  const rows = await db.query(`${baseSelect} where ${conds.join(" and ")} order by l.updated_at desc`, params);
  return rows.map(map);
}

export async function getEditorial(actor: Actor, id: string): Promise<EditorialLesson | null> {
  assertCan(actor.roles, "content.view_drafts");
  const db = await getDb();
  const [row] = await db.query(`${baseSelect} where l.id = $1`, [id]);
  if (!row) return null;
  const item = map(row);
  if (!can(actor.roles, "content.publish") && !can(actor.roles, "content.review") && item.authorId !== actor.userId) return null;
  return item;
}

export async function lessonHistory(id: string) {
  const db = await getDb();
  const versions = await db.query<{ version: number; title: string; change_note: string | null; created_at: Date; author: string | null }>(
    `select v.version, v.title, v.change_note, v.created_at, p.display_name as author from public.lesson_versions v
     left join public.profiles p on p.id = v.created_by where v.lesson_id = $1 order by v.version desc`,
    [id],
  );
  const reviews = await db.query<{ version: number; decision: string; notes: string; created_at: Date; reviewer: string | null; scope_confirmed: boolean }>(
    `select r.version, r.decision, r.notes, r.created_at, p.display_name as reviewer, r.scope_confirmed from public.clinical_reviews r
     left join public.profiles p on p.id = r.reviewer_id where r.lesson_id = $1 order by r.created_at desc`,
    [id],
  );
  const references = await db.query<{ id: string; version: number; citation: string; url: string | null; verified: boolean }>(
    "select id, version, citation, url, verified from public.content_references where lesson_id = $1 order by created_at",
    [id],
  );
  return { versions, reviews, references };
}

function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").slice(0, 80);
}

function assertAction(actor: Actor, item: EditorialLesson, action: WorkflowAction) {
  if (!allowedActions(item, actor.roles, actor.userId).includes(action)) throw new ForbiddenError(`content.${action}`);
}

async function load(id: string, q?: Queryable): Promise<EditorialLesson> {
  const db = q ?? (await getDb());
  const [row] = await db.query(`${baseSelect} where l.id = $1`, [id]);
  if (!row) throw new Error("Content not found");
  return map(row);
}

export async function createLesson(actor: Actor, input: LessonEditInput & { channel?: "library" | "journal"; slug?: string; expertId?: string | null }): Promise<string> {
  assertCan(actor.roles, "content.create");
  const db = await getDb();
  const clinical = input.requiresClinicalReview || input.riskCategories.length > 0;
  return db.tx(async (q) => {
    const [row] = await q.query<{ id: string }>(
      `insert into public.lessons (slug, channel, collection_id, format, duration_min, expert_id, difficulty, access_tier, is_gentle,
         partner_visible, requires_clinical_review, risk_categories, intended_audience, author_id, is_placeholder)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, true) returning id`,
      [input.slug ?? `${slugify(input.title)}-${Date.now().toString(36)}`, input.channel ?? "library", input.collectionId || null,
       input.format, input.durationMin, input.expertId ?? null, input.difficulty, input.accessTier, input.isGentle, input.partnerVisible,
       clinical, input.riskCategories, input.intendedAudience, actor.userId],
    );
    await insertVersion(q, row.id, 1, input, actor.userId);
    await audit(actor.userId, "content.create", { type: "lesson", id: row.id }, {}, q);
    return row.id;
  });
}

async function insertVersion(q: Queryable, lessonId: string, version: number, input: LessonEditInput, userId: string) {
  await q.query(
    `insert into public.lesson_versions (lesson_id, version, title, summary, objectives, precautions, prerequisites, takeaways, body, transcript, change_note, created_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [lessonId, version, input.title, input.summary, input.objectives, input.precautions, input.prerequisites, input.takeaways,
     input.body, input.transcript, input.changeNote ?? null, userId],
  );
}

/** Saving always creates a new immutable version; the live version stays live until the new one is approved and published. */
export async function updateLesson(actor: Actor, id: string, input: LessonEditInput): Promise<void> {
  const db = await getDb();
  await db.tx(async (q) => {
    const item = await load(id, q);
    assertAction(actor, item, "edit");
    const next = item.currentVersion + 1;
    await insertVersion(q, id, next, input, actor.userId);
    const clinical = input.requiresClinicalReview || input.riskCategories.length > 0 || (item.publishedVersion !== null && item.requiresClinicalReview);
    await q.query(
      `update public.lessons set current_version = $2, collection_id = $3, format = $4, duration_min = $5, difficulty = $6,
         access_tier = $7, is_gentle = $8, partner_visible = $9, requires_clinical_review = $10, risk_categories = $11,
         intended_audience = $12, status = case when status in ('approved','published','in_review') then 'draft'::workflow_status else status end
       where id = $1`,
      [id, next, input.collectionId || null, input.format, input.durationMin, input.difficulty, input.accessTier, input.isGentle,
       input.partnerVisible, clinical, input.riskCategories, input.intendedAudience],
    );
    await q.query("update public.review_assignments set status = 'withdrawn' where lesson_id = $1 and status = 'open'", [id]);
    await audit(actor.userId, "content.edit", { type: "lesson", id }, { version: next }, q);
  });
}

export async function submitForReview(actor: Actor, id: string): Promise<void> {
  const db = await getDb();
  await db.tx(async (q) => {
    const item = await load(id, q);
    assertAction(actor, item, "submit_for_review");
    await q.query("update public.lessons set status = 'in_review' where id = $1", [id]);
    await audit(actor.userId, "content.submit", { type: "lesson", id }, { version: item.currentVersion }, q);
  });
}

export async function assignReviewer(actor: Actor, id: string, reviewerId: string): Promise<void> {
  assertCan(actor.roles, "content.assign");
  const db = await getDb();
  await db.tx(async (q) => {
    const [ok] = await q.query("select 1 from public.user_roles where user_id = $1 and role = 'clinical_reviewer'", [reviewerId]);
    if (!ok) throw new Error("That person is not a clinical reviewer.");
    await q.query("update public.review_assignments set status = 'withdrawn' where lesson_id = $1 and status = 'open'", [id]);
    await q.query("insert into public.review_assignments (lesson_id, reviewer_id, assigned_by) values ($1, $2, $3)", [id, reviewerId, actor.userId]);
    await audit(actor.userId, "content.assign_reviewer", { type: "lesson", id }, { reviewerId }, q);
  });
}

export async function recordReview(
  actor: Actor, id: string, decision: "approved" | "changes_requested" | "rejected", notes: string, scopeConfirmed: boolean,
): Promise<void> {
  assertCan(actor.roles, "content.review");
  if (decision === "approved" && !scopeConfirmed) throw new Error("Please confirm the content is within your professional scope.");
  const db = await getDb();
  await db.tx(async (q) => {
    const item = await load(id, q);
    assertAction(actor, item, "record_review");
    await q.query(
      "insert into public.clinical_reviews (lesson_id, version, reviewer_id, decision, notes, scope_confirmed) values ($1, $2, $3, $4, $5, $6)",
      [id, item.currentVersion, actor.userId, decision, notes, scopeConfirmed],
    );
    if (decision === "approved") {
      await q.query(
        `update public.lessons set status = 'approved', last_reviewed_at = now(),
           next_review_at = now() + ($2 || ' months')::interval where id = $1`,
        [id, String(REVIEW_INTERVAL_MONTHS)],
      );
    } else {
      await q.query("update public.lessons set status = 'revision' where id = $1", [id]);
    }
    await q.query("update public.review_assignments set status = 'done' where lesson_id = $1 and reviewer_id = $2 and status = 'open'", [id, actor.userId]);
    await audit(actor.userId, "content.review", { type: "lesson", id }, { decision, version: item.currentVersion }, q);
  });
}

export async function approveNonClinical(actor: Actor, id: string): Promise<void> {
  const db = await getDb();
  await db.tx(async (q) => {
    const item = await load(id, q);
    if (requiresClinicalReview(item)) throw new ForbiddenError("content.approve_nonclinical (health content needs clinical review)");
    assertAction(actor, item, "approve_nonclinical");
    await q.query("update public.lessons set status = 'approved', last_reviewed_at = now(), next_review_at = now() + interval '12 months' where id = $1", [id]);
    await audit(actor.userId, "content.approve_nonclinical", { type: "lesson", id }, { version: item.currentVersion }, q);
  });
}

export async function publish(actor: Actor, id: string): Promise<void> {
  const db = await getDb();
  await db.tx(async (q) => {
    const item = await load(id, q);
    assertAction(actor, item, "publish");
    await q.query(
      "update public.lessons set status = 'published', published_version = current_version, published_at = now() where id = $1",
      [id],
    );
    await audit(actor.userId, "content.publish", { type: "lesson", id }, { version: item.currentVersion }, q);
  });
}

export async function archive(actor: Actor, id: string, restore = false): Promise<void> {
  const db = await getDb();
  await db.tx(async (q) => {
    const item = await load(id, q);
    assertAction(actor, item, restore ? "restore" : "archive");
    if (restore) {
      await q.query("update public.lessons set status = 'draft', published_version = null where id = $1", [id]);
    } else {
      await q.query("update public.lessons set status = 'archived' where id = $1", [id]);
    }
    await audit(actor.userId, restore ? "content.restore" : "content.archive", { type: "lesson", id }, {}, q);
  });
}

export async function addReference(actor: Actor, id: string, citation: string, url: string | null): Promise<void> {
  if (!can(actor.roles, "content.edit") && !can(actor.roles, "content.review")) throw new ForbiddenError("content.reference");
  const db = await getDb();
  const item = await load(id);
  await db.query(
    "insert into public.content_references (lesson_id, version, citation, url, added_by, verified) values ($1, $2, $3, $4, $5, $6)",
    [id, item.currentVersion, citation, url, actor.userId, can(actor.roles, "content.review")],
  );
  await audit(actor.userId, "content.add_reference", { type: "lesson", id });
}

export async function listReviewers(): Promise<{ id: string; name: string }[]> {
  const db = await getDb();
  return db.query(
    `select p.id, coalesce(e.name, p.display_name, 'Reviewer') as name from public.user_roles r
     join public.profiles p on p.id = r.user_id left join public.experts e on e.profile_user_id = p.id
     where r.role = 'clinical_reviewer' and p.deleted_at is null`,
  );
}

/** Aggregate, privacy-preserving engagement for experts: counts below 10 are suppressed. */
export async function aggregateEngagement(lessonIds: string[]): Promise<Map<string, string>> {
  const db = await getDb();
  const rows = await db.query<{ lesson_id: string; viewed: number }>(
    "select lesson_id, count(*)::int as viewed from public.progress_records where lesson_id = any($1::uuid[]) and status = 'viewed' group by lesson_id",
    [lessonIds],
  );
  const m = new Map<string, string>();
  for (const id of lessonIds) {
    const n = rows.find((r) => r.lesson_id === id)?.viewed ?? 0;
    m.set(id, n < 10 ? "fewer than 10" : String(n));
  }
  return m;
}
