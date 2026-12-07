import { randomUUID } from "node:crypto";
import type { Db, Queryable } from "./index";
import { featureFlagSeeds } from "@/config/features";
import { planSeeds } from "@/config/pricing";
import { collectionSeeds } from "@/content/collections";
import { expertSeeds } from "@/content/experts";
import { allLessonSeeds, expertKeyToSlug, placeholderBody } from "@/content/lessons";
import { flagshipProgram, weekSeeds } from "@/content/program";
import { emailTemplateSeeds } from "@/content/emails";

export const DEMO_PASSWORD = "demo-password-2026";

export const DEMO_ACCOUNTS = [
  { email: "member@demo.sensa.test", name: "Demo Member", roles: [], premium: true, label: "Premium member with sample activity" },
  { email: "free@demo.sensa.test", name: "Demo Free", roles: [], premium: false, label: "Free account, onboarding not started" },
  { email: "partner@demo.sensa.test", name: "Demo Partner", roles: [], premium: false, label: "Partner of the demo member (Partner Academy only)" },
  { email: "editor@demo.sensa.test", name: "Demo Editor", roles: ["content_editor"], premium: false, label: "Content editor" },
  { email: "reviewer@demo.sensa.test", name: "Demo Reviewer", roles: ["clinical_reviewer"], premium: false, label: "Clinical reviewer (fictional)" },
  { email: "expert@demo.sensa.test", name: "Demo Expert", roles: ["expert_contributor"], premium: false, label: "Expert contributor (fictional)" },
  { email: "support@demo.sensa.test", name: "Demo Support", roles: ["customer_support"], premium: false, label: "Customer support" },
  { email: "admin@demo.sensa.test", name: "Demo Admin", roles: ["super_admin"], premium: false, label: "Super admin" },
] as const;

async function seedCatalogue(q: Queryable, editorId: string | null): Promise<Map<string, string>> {
  for (const f of featureFlagSeeds) {
    await q.query("insert into public.feature_flags (key, enabled, description) values ($1, $2, $3) on conflict (key) do nothing", [f.key, f.enabled, f.description]);
  }
  for (const p of planSeeds) {
    await q.query(
      `insert into public.subscription_plans (id, name, interval, amount_minor, currency, active, founding, renews_at_minor, description, features, sort_order)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict (id) do nothing`,
      [p.id, p.name, p.interval, p.amountMinor, p.currency, p.active, p.founding, p.renewsAtMinor ?? null, p.description, p.features, p.sortOrder],
    );
  }
  for (const t of emailTemplateSeeds) {
    await q.query("insert into public.email_templates (key, subject, body) values ($1, $2, $3) on conflict (key) do nothing", [t.key, t.subject, t.body]);
  }
  for (const [i, c] of collectionSeeds.entries()) {
    await q.query("insert into public.collections (id, title, description, theme, audience, sort_order) values ($1,$2,$3,$4,$5,$6) on conflict (id) do nothing", [c.id, c.title, c.description, c.theme, c.audience, i]);
  }
  const expertIds = new Map<string, string>();
  for (const e of expertSeeds) {
    const [row] = await q.query<{ id: string }>(
      `insert into public.experts (slug, name, is_placeholder, title, specialty, country, bio, disclosures, published)
       values ($1,$2,true,$3,$4,$5,$6,$7,true) returning id`,
      [e.slug, e.name, e.title, e.specialty, e.country, e.bio, e.disclosures],
    );
    expertIds.set(e.slug, row.id);
    for (const c of e.credentials) await q.query("insert into public.expert_credentials (expert_id, label, verified) values ($1, $2, false)", [row.id, c]);
  }

  const lessonIds = new Map<string, string>();
  for (const s of allLessonSeeds) {
    const clinical = s.clinical !== false;
    const expertSlug = expertKeyToSlug[s.expert];
    const [row] = await q.query<{ id: string }>(
      `insert into public.lessons (slug, channel, collection_id, format, duration_min, expert_id, difficulty, access_tier, is_gentle, partner_visible,
         requires_clinical_review, risk_categories, topic, author_id, is_placeholder)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,true) returning id`,
      [s.slug, s.channel ?? "library", s.collection, s.format, s.minutes, expertSlug ? expertIds.get(expertSlug) : null, s.difficulty ?? "foundational",
       s.access ?? "premium", s.gentle ?? false, s.partner ?? false, clinical || (s.risk?.length ?? 0) > 0, s.risk ?? [], s.topic ?? null, editorId],
    );
    lessonIds.set(s.slug, row.id);
    const ph = placeholderBody(s.title, clinical);
    const chapters = s.minutes >= 6 ? [{ title: "Introduction", startSec: 0 }, { title: "Key ideas", startSec: Math.round(s.minutes * 20) }, { title: "Summary", startSec: Math.round(s.minutes * 50) }] : [];
    await q.query(
      `insert into public.lesson_versions (lesson_id, version, title, summary, objectives, precautions, prerequisites, takeaways, body, transcript, chapters, change_note, created_by)
       values ($1, 1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'Initial outline (placeholder)', $11)`,
      [row.id, s.title, s.summary, s.objectives ?? ["[Placeholder] Learning objectives to be written with the presenting expert."],
       s.precautions ?? (clinical ? ["[Placeholder] Relevant precautions will be written by the clinical reviewer."] : []),
       (s.prerequisites ?? []).map((p) => `Complete "${allLessonSeeds.find((x) => x.slug === p)?.title ?? p}" first`),
       ph.takeaways, ph.body, ph.transcript, JSON.stringify(chapters), editorId],
    );
    await q.query("insert into public.media_assets (lesson_id, kind, provider, duration_sec, is_placeholder) values ($1, $2, 'placeholder', $3, true)",
      [row.id, s.format === "guided_audio" ? "audio" : s.format === "article" || s.format === "faq" || s.format === "reflection" ? "image" : "video", s.minutes * 60]);
  }
  for (const s of allLessonSeeds) {
    for (const p of s.prerequisites ?? []) {
      await q.query("insert into public.lesson_prerequisites (lesson_id, requires_lesson_id) values ($1, $2)", [lessonIds.get(s.slug), lessonIds.get(p)]);
    }
  }
  // Non-health orientation content goes through the editorial (non-clinical) workflow and is published.
  for (const s of allLessonSeeds.filter((x) => x.clinical === false)) {
    const id = lessonIds.get(s.slug)!;
    await q.query("update public.lessons set status = 'in_review' where id = $1", [id]);
    await q.query("update public.lessons set status = 'approved', last_reviewed_at = now(), next_review_at = now() + interval '12 months' where id = $1", [id]);
    await q.query("update public.lessons set status = 'published', published_version = 1, published_at = now() where id = $1", [id]);
  }

  await q.query("insert into public.programs (id, title, description, is_flagship) values ($1, $2, $3, true)", [flagshipProgram.id, flagshipProgram.title, flagshipProgram.description]);
  for (const w of weekSeeds) {
    const [m] = await q.query<{ id: string }>(
      "insert into public.program_modules (program_id, week, title, summary, reflection_prompt) values ($1,$2,$3,$4,$5) returning id",
      [flagshipProgram.id, w.week, w.title, w.summary, w.reflection],
    );
    for (const [i, l] of w.lessons.entries()) {
      const id = lessonIds.get(l.slug);
      if (!id) throw new Error(`Program references unknown lesson ${l.slug}`);
      await q.query("insert into public.program_module_lessons (module_id, lesson_id, role, sort_order) values ($1,$2,$3,$4)", [m.id, id, l.role, i]);
    }
  }
  return lessonIds;
}

async function createDemoUser(q: Queryable, email: string, name: string, passwordHash: string): Promise<string> {
  const id = randomUUID();
  await q.query("insert into auth.users (id, email) values ($1, $2)", [id, email]);
  await q.query("insert into demo_auth.credentials (user_id, password_hash) values ($1, $2)", [id, passwordHash]);
  await q.query("update public.profiles set display_name = $2, is_demo = true, age_confirmed_at = now() where id = $1", [id, name]);
  for (const t of ["terms", "privacy", "adult_confirmation"]) {
    await q.query("insert into public.consent_records (user_id, consent_type, granted, policy_version) values ($1, $2, true, 'demo')", [id, t]);
  }
  return id;
}

/** Seeds catalogue data, and in demo mode, development-only accounts and sample activity. */
export async function seed(db: Db, opts: { demo: boolean; passwordHash?: string }): Promise<void> {
  const [done] = await db.query("select 1 from public.schema_meta where key = 'seeded'");
  if (done) return;
  await db.tx(async (q) => {
    const users = new Map<string, string>();
    if (opts.demo) {
      if (!opts.passwordHash) throw new Error("passwordHash required for demo seed");
      for (const a of DEMO_ACCOUNTS) {
        const id = await createDemoUser(q, a.email, a.name, opts.passwordHash);
        users.set(a.email, id);
        for (const r of a.roles) await q.query("insert into public.user_roles (user_id, role) values ($1, $2)", [id, r]);
      }
    }
    const editorId = users.get("editor@demo.sensa.test") ?? null;
    const lessons = await seedCatalogue(q, editorId);

    if (opts.demo) {
      const member = users.get("member@demo.sensa.test")!;
      const partner = users.get("partner@demo.sensa.test")!;
      const reviewer = users.get("reviewer@demo.sensa.test")!;
      const expert = users.get("expert@demo.sensa.test")!;
      // Fictional demo reviewer/expert accounts are linked to placeholder profiles for portal demos.
      await q.query("update public.experts set profile_user_id = $1 where slug = 'placeholder-pelvic-physiotherapist'", [reviewer]);
      await q.query("update public.experts set profile_user_id = $1 where slug = 'placeholder-sex-therapist'", [expert]);

      await q.query(
        "insert into public.subscriptions (user_id, plan_id, status, provider, current_period_end) values ($1, 'premium-annual', 'active', 'manual_grant', now() + interval '12 months')",
        [member],
      );
      await q.query(
        `insert into public.partner_invitations (inviter_id, invitee_email, token_hash, status, partner_user_id, accepted_at, share_display_name)
         values ($1, 'partner@demo.sensa.test', $2, 'accepted', $3, now(), true)`,
        [member, `demo-${randomUUID()}`, partner],
      );
      await q.query("insert into public.user_roles (user_id, role) values ($1, 'partner')", [partner]);

      // Sample member activity for dashboard states.
      await q.query("update public.profiles set onboarding_completed_at = now() where id = any($1::uuid[])", [[...users.values()]]);
      await q.query("insert into public.consent_records (user_id, consent_type, granted, policy_version) values ($1, 'health_data', true, 'demo')", [member]);
      await q.query("update public.user_preferences set learning_prefs = '{short_daily,audio_relaxation}', time_pref = '10' where user_id = $1", [member]);
      await q.query("insert into private_health.onboarding_responses (user_id, goals, experience) values ($1, '{understand_vulvodynia,pelvic_floor_tension}', '{new_to_topic}')", [member]);
      const viewed = ["welcome-to-sensa", "what-sensa-can-and-cannot-offer", "defining-your-goals", "vulvar-anatomy"];
      for (const [i, s] of viewed.entries()) {
        await q.query("insert into public.progress_records (user_id, lesson_id, status, seconds_spent, completed_at, updated_at) values ($1,$2,'viewed',$3, now(), now() - ($4 || ' hours')::interval)", [member, lessons.get(s), 240 + i * 30, String(48 - i * 10)]);
      }
      await q.query("insert into public.progress_records (user_id, lesson_id, status, position_sec, seconds_spent) values ($1,$2,'started',140,140)", [member, lessons.get("pelvic-floor-anatomy")]);
      for (const s of ["five-minute-grounding", "how-the-nervous-system-processes-pain", "preparing-for-a-medical-appointment"]) {
        await q.query("insert into public.saved_lessons (user_id, lesson_id) values ($1, $2)", [member, lessons.get(s)]);
      }
      const [r] = await q.query<{ id: string }>("insert into public.routines (user_id, name, time_of_day) values ($1, 'Evening wind-down', 'evening') returning id", [member]);
      for (const [i, s] of ["five-minute-grounding", "evening-wind-down"].entries()) {
        await q.query("insert into public.routine_items (routine_id, lesson_id, sort_order) values ($1, $2, $3)", [r.id, lessons.get(s), i]);
      }

      // Editorial queue examples: items awaiting review by the (fictional) demo reviewer.
      for (const s of ["what-is-vulvodynia", "pelvic-floor-function", "how-the-nervous-system-processes-pain", "vulvar-anatomy", "pelvic-physio-explained", "consent-and-changing-your-mind"]) {
        const id = lessons.get(s)!;
        await q.query("update public.lessons set status = 'in_review' where id = $1", [id]);
        await q.query("insert into public.review_assignments (lesson_id, reviewer_id, assigned_by) values ($1, $2, $3)", [id, reviewer, editorId]);
      }
      const expertDraft = lessons.get("sensate-focus-education")!;
      await q.query("update public.lessons set author_id = $2 where id = $1", [expertDraft, expert]);
    }

    await q.query("insert into public.schema_meta (key, value) values ('seeded', now()::text)");
  });
}
