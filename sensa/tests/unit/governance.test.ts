import { describe, it, expect, beforeAll } from "vitest";
import { freshDemoDb } from "../support/db";
import type { Db } from "@/lib/db";
import * as editorial from "@/lib/services/editorial";
import { listLessons } from "@/lib/services/content";
import { allowedActions } from "@/lib/governance";

let db: Db;
let users: Record<string, string>;
const lessonId = async (slug: string) => (await db.query<{ id: string }>("select id from public.lessons where slug = $1", [slug]))[0].id;

beforeAll(async () => {
  ({ db, users } = await freshDemoDb());
});

describe("clinical content governance", () => {
  it("seeds only non-clinical orientation content as published", async () => {
    const live = await listLessons({ channel: "any" }, { preview: false });
    expect(live.length).toBeGreaterThan(0);
    expect(live.every((l) => !l.requiresClinicalReview)).toBe(true);
    const all = await db.query<{ n: number }>("select count(*)::int as n from public.lessons where requires_clinical_review and published_version is not null");
    expect(all[0].n).toBe(0);
  });

  it("database refuses to publish health content without clinical approval, even via raw SQL", async () => {
    const id = await lessonId("what-are-vaginal-dilators");
    await expect(db.query("update public.lessons set status = 'approved' where id = $1", [id])).rejects.toThrow(/clinical review/);
    await expect(db.query("update public.lessons set published_version = 1, status = 'published' where id = $1", [id])).rejects.toThrow();
    await expect(db.query("update public.lessons set requires_clinical_review = false where id = $1", [id])).rejects.toThrow(); // risk categories
  });

  it("rejects new content inserted as published", async () => {
    await expect(
      db.query("insert into public.lessons (slug, format, status, published_version) values ('x-direct', 'article', 'published', 1)"),
    ).rejects.toThrow(/draft/);
  });

  it("editors cannot approve clinical content; reviewer approval then editor publish works", async () => {
    const editor = { userId: users.editor, roles: ["content_editor" as const] };
    const reviewer = { userId: users.reviewer, roles: ["clinical_reviewer" as const] };
    const id = await lessonId("pelvic-floor-function"); // seeded in_review
    await expect(editorial.approveNonClinical(editor, id)).rejects.toThrow();
    await expect(editorial.publish(editor, id)).rejects.toThrow();
    await expect(editorial.recordReview(reviewer, id, "approved", "ok", false)).rejects.toThrow(/scope/);
    await editorial.recordReview(reviewer, id, "approved", "Reviewed within scope", true);
    await expect(editorial.publish(reviewer, id)).rejects.toThrow(); // reviewers cannot publish
    await editorial.publish(editor, id);
    const live = await listLessons({ slugs: ["pelvic-floor-function"] }, { preview: false });
    expect(live).toHaveLength(1);
    expect(live[0].version).toBe(1);
  });

  it("editing live content creates a new draft version while the approved version stays live", async () => {
    const editor = { userId: users.editor, roles: ["content_editor" as const] };
    const id = await lessonId("pelvic-floor-function");
    const item = (await editorial.getEditorial(editor, id))!;
    await editorial.updateLesson(editor, id, {
      title: "Changed title", summary: item.summary, collectionId: item.collectionId ?? "", format: item.format, durationMin: item.durationMin,
      difficulty: "foundational", accessTier: "free", isGentle: false, partnerVisible: false, requiresClinicalReview: false, riskCategories: [],
      intendedAudience: item.intendedAudience, objectives: [], precautions: [], prerequisites: [], takeaways: [], body: "new", transcript: "",
    });
    const after = (await editorial.getEditorial(editor, id))!;
    expect(after.currentVersion).toBe(2);
    expect(after.status).toBe("draft");
    expect(after.requiresClinicalReview).toBe(true); // cannot be relaxed on live content
    const live = await listLessons({ slugs: ["pelvic-floor-function"] }, { preview: false });
    expect(live[0].title).not.toBe("Changed title");
    expect(live[0].version).toBe(1);
  });

  it("lesson versions are immutable and audit logs append-only", async () => {
    await expect(db.query("update public.lesson_versions set title = 'x'")).rejects.toThrow(/immutable/);
    await expect(db.query("delete from public.audit_logs")).rejects.toThrow(/cannot/);
  });

  it("reviewers cannot review their own drafts", async () => {
    const id = await lessonId("body-image");
    await db.query("insert into public.lesson_versions (lesson_id, version, title, summary, created_by) values ($1, 2, 't', 's', $2)", [id, users.reviewer]);
    await db.query("update public.lessons set current_version = 2, status = 'in_review' where id = $1", [id]);
    await expect(
      db.query("insert into public.clinical_reviews (lesson_id, version, reviewer_id, decision, scope_confirmed) values ($1, 2, $2, 'approved', true)", [id, users.reviewer]),
    ).rejects.toThrow(/wrote/);
  });

  it("allowedActions offers publishing only to editors and review only to reviewers", () => {
    const item = { status: "approved" as const, requiresClinicalReview: true, riskCategories: [], publishedVersion: null, currentVersion: 1, authorId: "a" };
    expect(allowedActions(item, ["content_editor"], "e")).toContain("publish");
    expect(allowedActions(item, ["clinical_reviewer"], "r")).not.toContain("publish");
    expect(allowedActions({ ...item, status: "in_review" }, ["clinical_reviewer"], "r")).toContain("record_review");
    expect(allowedActions({ ...item, status: "in_review" }, ["content_editor"], "e")).not.toContain("approve_nonclinical");
    expect(allowedActions({ ...item, status: "in_review" }, ["expert_contributor"], "x")).toEqual([]);
  });
});
