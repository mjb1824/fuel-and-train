import "server-only";
import { getDb, type Queryable } from "@/lib/db";
import { draftPreviewEnabled } from "@/lib/env";
import type { ContentFormat, LessonDetail, LessonView, WorkflowStatus } from "@/lib/types";

/**
 * Catalogue reads. Members and visitors see only the live (published, approved)
 * version of each item. In demo mode only, items that have never been published
 * are shown as clearly labelled draft previews so the prototype can be explored.
 */

interface Row {
  id: string; slug: string; channel: "library" | "journal"; title: string; summary: string; format: ContentFormat;
  duration_min: number; collection_id: string | null; collection_title: string | null;
  expert_id: string | null; expert_slug: string | null; expert_name: string | null; expert_title: string | null;
  expert_specialty: string | null; expert_placeholder: boolean | null;
  difficulty: LessonView["difficulty"]; access_tier: "free" | "premium"; is_gentle: boolean; partner_visible: boolean;
  requires_clinical_review: boolean; risk_categories: string[]; topic: string | null; status: WorkflowStatus;
  view_version: number; published_version: number | null; is_placeholder: boolean;
  last_reviewed_at: Date | null; next_review_at: Date | null; has_prereqs: boolean;
}

function selectSql(preview: boolean, where = "true", order = "c.sort_order nulls last, l.created_at") {
  const versionExpr = preview ? "coalesce(l.published_version, l.current_version)" : "l.published_version";
  return `
    select l.id, l.slug, l.channel, v.title, v.summary, l.format, l.duration_min, l.collection_id, c.title as collection_title,
      e.id as expert_id, e.slug as expert_slug, e.name as expert_name, e.title as expert_title, e.specialty as expert_specialty,
      e.is_placeholder as expert_placeholder,
      l.difficulty, l.access_tier, l.is_gentle, l.partner_visible, l.requires_clinical_review, l.risk_categories, l.topic,
      l.status, v.version as view_version, l.published_version, l.is_placeholder, l.last_reviewed_at, l.next_review_at,
      exists (select 1 from public.lesson_prerequisites p where p.lesson_id = l.id) as has_prereqs
    from public.lessons l
    join public.lesson_versions v on v.lesson_id = l.id and v.version = ${versionExpr}
    left join public.collections c on c.id = l.collection_id
    left join public.experts e on e.id = l.expert_id
    where l.status <> 'archived' and (${where})
    order by ${order}`;
}

function toView(r: Row): LessonView {
  return {
    id: r.id, slug: r.slug, channel: r.channel, title: r.title, summary: r.summary, format: r.format,
    durationMin: r.duration_min, collectionId: r.collection_id, collectionTitle: r.collection_title,
    expert: r.expert_id
      ? { id: r.expert_id, slug: r.expert_slug!, name: r.expert_name!, title: r.expert_title!, specialty: r.expert_specialty!, isPlaceholder: Boolean(r.expert_placeholder) }
      : null,
    difficulty: r.difficulty, accessTier: r.access_tier, isGentle: r.is_gentle, partnerVisible: r.partner_visible,
    requiresClinicalReview: r.requires_clinical_review, riskCategories: r.risk_categories, topic: r.topic, status: r.status,
    version: r.view_version, isDraftPreview: r.published_version === null || r.view_version !== r.published_version,
    isPlaceholder: r.is_placeholder, lastReviewedAt: r.last_reviewed_at, nextReviewAt: r.next_review_at, hasPrerequisites: r.has_prereqs,
  };
}

export interface LessonFilter {
  collectionId?: string;
  channel?: "library" | "journal" | "any";
  format?: ContentFormat;
  gentleOnly?: boolean;
  partnerOnly?: boolean;
  ids?: string[];
  slugs?: string[];
  query?: string;
  maxMinutes?: number;
}

export async function listLessons(filter: LessonFilter = {}, opts: { preview?: boolean; q?: Queryable } = {}): Promise<LessonView[]> {
  const preview = opts.preview ?? draftPreviewEnabled;
  const q = opts.q ?? (await getDb());
  const conds: string[] = [];
  const params: unknown[] = [];
  const p = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  if (filter.channel !== "any") conds.push(`l.channel = ${p(filter.channel ?? "library")}`);
  if (filter.collectionId) conds.push(`l.collection_id = ${p(filter.collectionId)}`);
  if (filter.format) conds.push(`l.format = ${p(filter.format)}`);
  // "Something gentle": low-intensity, non-invasive items only.
  if (filter.gentleOnly) conds.push("l.is_gentle and not (l.risk_categories && array['internal_technique','dilator']::text[])");
  if (filter.partnerOnly) conds.push("l.partner_visible");
  if (filter.ids) conds.push(`l.id = any(${p(filter.ids)}::uuid[])`);
  if (filter.slugs) conds.push(`l.slug = any(${p(filter.slugs)}::text[])`);
  if (filter.maxMinutes) conds.push(`l.duration_min <= ${p(filter.maxMinutes)}`);
  if (filter.query) conds.push(`(v.title ilike ${p(`%${filter.query}%`)} or v.summary ilike $${params.length})`);
  const rows = await q.query<Row>(selectSql(preview, conds.length ? conds.map((c) => `(${c})`).join(" and ") : "true"), params);
  return rows.map(toView);
}

export async function getLessonsBySlugs(slugs: string[]): Promise<Map<string, LessonView>> {
  const list = await listLessons({ slugs, channel: "any" });
  return new Map(list.map((l) => [l.slug, l]));
}

export async function getLesson(slug: string, opts: { preview?: boolean } = {}): Promise<LessonDetail | null> {
  const preview = opts.preview ?? draftPreviewEnabled;
  const db = await getDb();
  const rows = await db.query<Row>(selectSql(preview, "l.slug = $1"), [slug]);
  if (!rows[0]) return null;
  const view = toView(rows[0]);
  const [v] = await db.query<{
    objectives: string[]; precautions: string[]; prerequisites: string[]; takeaways: string[]; body: string; transcript: string;
    chapters: { title: string; startSec: number }[]; author: string | null; intended_audience: string;
  }>(
    `select v.objectives, v.precautions, v.prerequisites, v.takeaways, v.body, v.transcript, v.chapters,
       coalesce(e.name, case when l.author_id is null then null else 'SENSA editorial team' end) as author, l.intended_audience
     from public.lesson_versions v join public.lessons l on l.id = v.lesson_id
     left join public.experts e on e.profile_user_id = l.author_id
     where v.lesson_id = $1 and v.version = $2`,
    [view.id, view.version],
  );
  const references = await db.query<{ citation: string; url: string | null; verified: boolean }>(
    "select citation, url, verified from public.content_references where lesson_id = $1 and version = $2 order by created_at",
    [view.id, view.version],
  );
  const prereqs = await db.query<{ id: string; slug: string; title: string }>(
    `select l.id, l.slug, v.title from public.lesson_prerequisites p
     join public.lessons l on l.id = p.requires_lesson_id
     join public.lesson_versions v on v.lesson_id = l.id and v.version = coalesce(l.published_version, l.current_version)
     where p.lesson_id = $1`,
    [view.id],
  );
  const [reviewer] = await db.query<{ name: string; credentials: string[] | null }>(
    `select coalesce(e.name, p.display_name, 'Clinical reviewer') as name,
       (select array_agg(c.label) from public.expert_credentials c where c.expert_id = e.id and c.verified) as credentials
     from public.clinical_reviews r
     join public.profiles p on p.id = r.reviewer_id
     left join public.experts e on e.profile_user_id = r.reviewer_id
     where r.lesson_id = $1 and r.version = $2 and r.decision = 'approved'
     order by r.created_at desc limit 1`,
    [view.id, view.version],
  );
  return {
    ...view,
    objectives: v.objectives, precautions: v.precautions, prerequisites: v.prerequisites, takeaways: v.takeaways,
    body: v.body, transcript: v.transcript, chapters: v.chapters ?? [], references, prerequisiteLessons: prereqs,
    reviewer: reviewer ? { name: reviewer.name, credentials: reviewer.credentials ?? [] } : null,
    author: v.author, intendedAudience: v.intended_audience,
  };
}

export interface CollectionView {
  id: string; title: string; description: string; theme: string; audience: "member" | "partner"; lessonCount: number;
}

export async function listCollections(): Promise<CollectionView[]> {
  const db = await getDb();
  const versionCond = draftPreviewEnabled ? "true" : "l.published_version is not null";
  return (
    await db.query<{ id: string; title: string; description: string; theme: string; audience: "member" | "partner"; n: number }>(
      `select c.id, c.title, c.description, c.theme, c.audience,
         (select count(*)::int from public.lessons l where l.collection_id = c.id and l.status <> 'archived' and ${versionCond}) as n
       from public.collections c order by c.sort_order`,
    )
  ).map((r) => ({ ...r, lessonCount: r.n }));
}

export async function getCollection(id: string): Promise<CollectionView | null> {
  return (await listCollections()).find((c) => c.id === id) ?? null;
}

export interface ProgramWeek {
  id: string; week: number; title: string; summary: string; reflectionPrompt: string | null;
  lessons: (LessonView & { role: string })[];
}

export async function getProgram(programId: string): Promise<{ id: string; title: string; description: string; weeks: ProgramWeek[] } | null> {
  const db = await getDb();
  const [program] = await db.query<{ id: string; title: string; description: string }>("select id, title, description from public.programs where id = $1", [programId]);
  if (!program) return null;
  const modules = await db.query<{ id: string; week: number; title: string; summary: string; reflection_prompt: string | null }>(
    "select id, week, title, summary, reflection_prompt from public.program_modules where program_id = $1 order by week",
    [programId],
  );
  const links = await db.query<{ module_id: string; lesson_id: string; role: string; sort_order: number }>(
    `select ml.module_id, ml.lesson_id, ml.role, ml.sort_order from public.program_module_lessons ml
     join public.program_modules m on m.id = ml.module_id where m.program_id = $1 order by ml.sort_order`,
    [programId],
  );
  const lessons = await listLessons({ ids: [...new Set(links.map((l) => l.lesson_id))] });
  const byId = new Map(lessons.map((l) => [l.id, l]));
  return {
    ...program,
    weeks: modules.map((m) => ({
      id: m.id, week: m.week, title: m.title, summary: m.summary, reflectionPrompt: m.reflection_prompt,
      lessons: links.filter((l) => l.module_id === m.id && byId.has(l.lesson_id)).map((l) => ({ ...byId.get(l.lesson_id)!, role: l.role })),
    })),
  };
}

export async function listPrograms(): Promise<{ id: string; title: string; description: string; isFlagship: boolean }[]> {
  const db = await getDb();
  return (await db.query<{ id: string; title: string; description: string; is_flagship: boolean }>("select * from public.programs order by is_flagship desc"))
    .map((p) => ({ id: p.id, title: p.title, description: p.description, isFlagship: p.is_flagship }));
}

/** Library-wide counts for marketing pages (no user data). */
export async function libraryStats(): Promise<{ lessons: number; masterclasses: number; audio: number; collections: number }> {
  const all = await listLessons();
  return {
    lessons: all.length,
    masterclasses: all.filter((l) => l.format === "masterclass").length,
    audio: all.filter((l) => l.format === "guided_audio").length,
    collections: (await listCollections()).length,
  };
}
