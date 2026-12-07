import { describe, it, expect, beforeAll } from "vitest";
import { freshDemoDb } from "../support/db";
import { asUser, asAnon, type Db } from "@/lib/db";
import * as member from "@/lib/services/member";
import * as partners from "@/lib/services/partners";
import { sanitizeEvent } from "@/lib/analytics";
import { canAccessLesson } from "@/lib/entitlements";
import { listLessons } from "@/lib/services/content";
import type { Session } from "@/lib/types";

let db: Db;
let users: Record<string, string>;

beforeAll(async () => {
  ({ db, users } = await freshDemoDb());
});

describe("row-level security on member data", () => {
  it("a user cannot read another user's health data, progress, saved items or routines", async () => {
    const other = users.free;
    const seen = await asUser(other, async (q) => ({
      health: await q.query("select * from private_health.onboarding_responses"),
      checkins: await q.query("select * from private_health.checkins"),
      progress: await q.query("select * from public.progress_records"),
      saved: await q.query("select * from public.saved_lessons"),
      routines: await q.query("select * from public.routines"),
      consents: await q.query("select * from public.consent_records where user_id = $1", [users.member]),
    }));
    expect(seen.health).toHaveLength(0);
    expect(seen.progress).toHaveLength(0);
    expect(seen.saved).toHaveLength(0);
    expect(seen.routines).toHaveLength(0);
    expect(seen.consents).toHaveLength(0);
    const own = await asUser(users.member, (q) => q.query("select * from private_health.onboarding_responses"));
    expect(own).toHaveLength(1);
  });

  it("a user cannot write rows for someone else", async () => {
    await expect(
      asUser(users.free, (q) => q.query("insert into public.saved_lessons (user_id, lesson_id) select $1, id from public.lessons limit 1", [users.member])),
    ).rejects.toThrow(/row-level security/);
    await expect(
      asUser(users.free, (q) => q.query("insert into private_health.checkins (user_id, wellbeing) values ($1, 3)", [users.member])),
    ).rejects.toThrow(/row-level security/);
  });

  it("a user cannot grant themselves roles or premium", async () => {
    await expect(asUser(users.free, (q) => q.query("insert into public.user_roles (user_id, role) values ($1, 'super_admin')", [users.free]))).rejects.toThrow();
    await expect(
      asUser(users.free, (q) => q.query("insert into public.subscriptions (user_id, status, provider) values ($1, 'active', 'manual_grant')", [users.free])),
    ).rejects.toThrow();
    await expect(asUser(users.free, (q) => q.query("update public.profiles set is_demo = false where id = $1", [users.free]))).rejects.toThrow();
  });

  it("anonymous visitors cannot read draft or premium lesson text", async () => {
    const versions = await asAnon((q) =>
      q.query<{ lesson_id: string }>("select v.lesson_id from public.lesson_versions v join public.lessons l on l.id = v.lesson_id where l.published_version is null"),
    );
    expect(versions).toHaveLength(0);
    await expect(asAnon((q) => q.query("select * from public.profiles"))).rejects.toThrow(/permission denied/);
  });

  it("no staff role has a policy on private_health tables", async () => {
    const policies = await db.query<{ roles: string[] }>("select roles::text[] as roles from pg_policies where schemaname = 'private_health'");
    expect(policies.length).toBeGreaterThan(0);
    for (const p of policies) expect(p.roles).toEqual(["authenticated"]);
    const quals = await db.query<{ qual: string }>("select qual from pg_policies where schemaname = 'private_health'");
    for (const q of quals) expect(q.qual).toContain("auth.uid()");
  });
});

describe("health data consent", () => {
  it("refuses to store onboarding goals or check-ins without health-data consent", async () => {
    await expect(member.saveHealthInterests(users.free, { goals: ["explore"], experience: [] })).rejects.toThrow(/consent/);
    await expect(member.saveCheckIn(users.free, { wellbeing: 3, comfort: null, confidence: null, stress: null, familiarity: null, note: null })).rejects.toThrow(/consent/);
  });

  it("withdrawing consent erases health records", async () => {
    await member.recordConsent(users.free, "health_data", true);
    await member.saveHealthInterests(users.free, { goals: ["explore"], experience: ["prefer_not"] });
    await member.saveCheckIn(users.free, { wellbeing: 4, comfort: null, confidence: null, stress: null, familiarity: null, note: "private" });
    expect(await member.getHealthInterests(users.free)).not.toBeNull();
    await member.withdrawHealthConsent(users.free);
    expect(await member.getHealthInterests(users.free)).toBeNull();
    expect(await member.listCheckIns(users.free)).toHaveLength(0);
    expect((await member.currentConsents(users.free)).health_data).toBe(false);
  });

  it("suggestions never include internal techniques, dilator use or exercise demos", async () => {
    const suggested = await member.suggestedLessons(["dilator_education", "pelvic_floor_tension"], "flexible", 50);
    for (const l of suggested) {
      expect(l.riskCategories).not.toContain("internal_technique");
      expect(l.riskCategories).not.toContain("dilator");
      expect(l.format).not.toBe("exercise_demo");
    }
  });
});

describe("partner access", () => {
  it("partner sees only an optional display name and none of the member's data", async () => {
    const ctx = await partners.partnerContext(users.partner);
    expect(Object.keys(ctx!)).toEqual(["inviterName"]);
    const seen = await asUser(users.partner, async (q) => ({
      health: await q.query("select * from private_health.onboarding_responses"),
      progress: await q.query("select * from public.progress_records"),
      saved: await q.query("select * from public.saved_lessons"),
      routines: await q.query("select * from public.routines"),
      inviterProfile: await q.query("select * from public.profiles where id = $1", [users.member]),
    }));
    for (const v of Object.values(seen)) expect(v).toHaveLength(0);
  });

  it("partners can access Partner Academy lessons only", async () => {
    const partnerSession: Session = { userId: users.partner, email: "p", displayName: null, roles: ["partner", "free_user"], isPremium: false, hasPartnerAccess: true, onboardingCompleted: false, isDemoAccount: true };
    const lessons = await listLessons({}, { preview: true });
    const partnerLesson = lessons.find((l) => l.partnerVisible && l.accessTier === "premium")!;
    const other = lessons.find((l) => !l.partnerVisible && l.accessTier === "premium")!;
    expect(canAccessLesson(partnerSession, partnerLesson).allowed).toBe(true);
    expect(canAccessLesson(partnerSession, other).allowed).toBe(false);
  });

  it("revoking an invitation removes partner access", async () => {
    const [inv] = await db.query<{ id: string }>("select id from public.partner_invitations where inviter_id = $1", [users.member]);
    await partners.revokeInvitation(users.free, inv.id); // not the inviter: no effect
    expect((await db.query("select 1 from public.user_roles where user_id = $1 and role = 'partner'", [users.partner])).length).toBe(1);
    await partners.revokeInvitation(users.member, inv.id);
    expect((await db.query("select 1 from public.user_roles where user_id = $1 and role = 'partner'", [users.partner])).length).toBe(0);
  });
});

describe("entitlements", () => {
  const base: Session = { userId: "u", email: "e", displayName: null, roles: ["free_user"], isPremium: false, hasPartnerAccess: false, onboardingCompleted: true, isDemoAccount: false };
  it("premium lessons require an active membership", async () => {
    const lessons = await listLessons({}, { preview: true });
    const premium = lessons.find((l) => l.accessTier === "premium")!;
    const free = lessons.find((l) => l.accessTier === "free")!;
    expect(canAccessLesson(null, premium)).toEqual({ allowed: false, reason: "sign_in" });
    expect(canAccessLesson(base, premium)).toEqual({ allowed: false, reason: "premium" });
    expect(canAccessLesson({ ...base, isPremium: true, roles: ["member"] }, premium).allowed).toBe(true);
    expect(canAccessLesson(base, free).allowed).toBe(true);
  });
});

describe("analytics never records sensitive information", () => {
  it("drops unknown events and member/lesson paths", () => {
    expect(sanitizeEvent("symptom_selected", "pain")).toBeNull();
    expect(sanitizeEvent("page_view", "/app/lesson/what-are-vaginal-dilators")).toBeNull();
    expect(sanitizeEvent("page_view", "/learn/vulvodynia")).toBeNull();
    expect(sanitizeEvent("page_view", "/pricing?goal=painful-sex")).toBeNull();
    expect(sanitizeEvent("page_view", "/onboarding")).toBeNull();
    expect(sanitizeEvent("page_view", "/pricing")).toEqual({ event: "page_view", dimension: "/pricing" });
    expect(sanitizeEvent("lesson_viewed", "dilator-education")).toEqual({ event: "lesson_viewed", dimension: "" });
    expect(sanitizeEvent("onboarding_completed", "understand_vulvodynia")).toEqual({ event: "onboarding_completed", dimension: "" });
  });
});

describe("account deletion and export", () => {
  it("export includes the user's own data; deletion removes everything", async () => {
    const data = await member.exportUserData(users.member);
    expect(data.healthInterests).toBeTruthy();
    expect((data.saved as unknown[]).length).toBe(3);
    await member.deleteAccount(users.member);
    for (const t of ["public.profiles where id", "private_health.onboarding_responses where user_id", "public.progress_records where user_id", "public.saved_lessons where user_id", "public.routines where user_id", "public.consent_records where user_id"]) {
      const rows = await db.query(`select 1 from ${t} = $1`, [users.member]);
      expect(rows).toHaveLength(0);
    }
  });
});
