import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getLesson, listLessons } from "@/lib/services/content";
import { getProgress, listSaved, listRoutines } from "@/lib/services/member";
import { canAccessLesson } from "@/lib/entitlements";
import { FORMAT_LABELS, RISK_LABELS } from "@/lib/types";
import { STATUS_LABELS } from "@/lib/governance";
import { addToRoutineAction } from "@/app/actions/member";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { DraftNotice } from "./DraftNotice";
import { MediaPlayer } from "./MediaPlayer";
import { MarkViewedButton, ReportConcern, SaveButton } from "./LessonActions";
import { LessonCard } from "./LessonCard";

const dateFmt = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(d) : "Not yet reviewed");

export async function LessonPage({ slug, base }: { slug: string; base: "/app/lesson" | "/partner/lesson" }) {
  const session = await getSession();
  if (!session) notFound();
  const lesson = await getLesson(slug);
  if (!lesson) notFound();
  const access = canAccessLesson(session, lesson);
  if (!access.allowed && access.reason === "partner_only") notFound();

  const [progress, saved, routines, related] = await Promise.all([
    getProgress(session.userId),
    listSaved(session.userId),
    base === "/app/lesson" ? listRoutines(session.userId) : Promise.resolve([]),
    lesson.collectionId ? listLessons({ collectionId: lesson.collectionId }) : Promise.resolve([]),
  ]);
  const record = progress.find((p) => p.lessonId === lesson.id);
  const viewedIds = new Set(progress.filter((p) => p.status === "viewed").map((p) => p.lessonId));
  const missingPrereqs = lesson.prerequisiteLessons.filter((p) => !viewedIds.has(p.id));
  const kind = lesson.format === "guided_audio" ? "audio" : "video";
  const hasMedia = !["article", "faq", "reflection", "interactive_illustration"].includes(lesson.format);
  const relatedLessons = related.filter((r) => r.id !== lesson.id && (base === "/app/lesson" || r.partnerVisible)).slice(0, 3);

  return (
    <article className="grid gap-10">
      <header>
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <ol className="flex flex-wrap gap-1">
            <li><Link href={base === "/app/lesson" ? "/app/explore" : "/partner"} className="underline underline-offset-2">{base === "/app/lesson" ? "Explore" : "Partner Academy"}</Link> /</li>
            {lesson.collectionId && base === "/app/lesson" && <li><Link href={`/app/explore/${lesson.collectionId}`} className="underline underline-offset-2">{lesson.collectionTitle}</Link> /</li>}
            <li aria-current="page" className="truncate">{lesson.title}</li>
          </ol>
        </nav>
        <div className="mt-5 flex flex-wrap gap-2">
          <Badge tone="plum">{FORMAT_LABELS[lesson.format]}</Badge>
          <Badge>{lesson.durationMin} min</Badge>
          <Badge className="capitalize">{lesson.difficulty}</Badge>
          {lesson.accessTier === "free" && <Badge tone="sage">Free</Badge>}
          {lesson.riskCategories.map((r) => <Badge key={r} tone="warn">{RISK_LABELS[r]}</Badge>)}
        </div>
        <h1 className="mt-4 text-4xl text-aubergine sm:text-6xl">{lesson.title}</h1>
        <p className="mt-4 max-w-3xl text-lg text-muted">{lesson.summary}</p>
      </header>

      {lesson.isDraftPreview && <DraftNotice />}

      <dl className="grid gap-4 rounded-[var(--radius-card)] bg-cream p-6 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div><dt className="text-muted">Instructor</dt><dd className="mt-1 font-medium">{lesson.expert ? <Link href={`/experts/${lesson.expert.slug}`} className="underline underline-offset-2">{lesson.expert.name}</Link> : "SENSA editorial team"}</dd></div>
        <div><dt className="text-muted">Credentials</dt><dd className="mt-1 font-medium">{lesson.expert?.isPlaceholder ? "Placeholder — not verified" : lesson.reviewer?.credentials.join(", ") || "See expert profile"}</dd></div>
        <div><dt className="text-muted">Clinical review</dt><dd className="mt-1 font-medium">{lesson.requiresClinicalReview ? (lesson.reviewer ? `${lesson.reviewer.name}, ${dateFmt(lesson.lastReviewedAt)}` : "Not yet reviewed") : "Not health content — editorial review"}</dd></div>
        <div><dt className="text-muted">Status · version</dt><dd className="mt-1 font-medium">{STATUS_LABELS[lesson.status]} · v{lesson.version}{lesson.nextReviewAt && !lesson.isDraftPreview ? ` · next review ${dateFmt(lesson.nextReviewAt)}` : ""}</dd></div>
        <div className="sm:col-span-2 lg:col-span-4"><dt className="text-muted">Intended audience</dt><dd className="mt-1">{lesson.intendedAudience}</dd></div>
      </dl>

      {!access.allowed ? (
        <section aria-labelledby="locked" className="rounded-[var(--radius-card)] bg-aubergine p-8 text-cream on-dark">
          <h2 id="locked" className="text-3xl text-white">{access.reason === "premium" ? "Part of Premium membership" : "Not available"}</h2>
          <p className="mt-2 max-w-xl text-cream/85">You can read the overview above. The full lesson, transcript and resources are included with Premium.</p>
          {access.reason === "premium" && <div className="mt-6"><ButtonLink href="/pricing" variant="light">See membership options</ButtonLink></div>}
        </section>
      ) : missingPrereqs.length > 0 ? (
        <section aria-labelledby="before" className="rounded-[var(--radius-card)] border-2 border-plum/40 bg-white p-8">
          <h2 id="before" className="text-3xl text-aubergine">Before this lesson</h2>
          <p className="mt-2 text-muted">This lesson has safety prerequisites. Please view the following first — they explain when this content may not be appropriate for you.</p>
          <ul className="mt-5 grid gap-2">
            {lesson.prerequisiteLessons.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <span aria-hidden="true">{viewedIds.has(p.id) ? "✓" : "○"}</span>
                <Link href={`${base}/${p.slug}`} className="font-medium text-plum underline underline-offset-2">{p.title}</Link>
                <span className="sr-only">{viewedIds.has(p.id) ? "(viewed)" : "(not yet viewed)"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-muted">Nothing unlocks because time has passed — only by reading the related safety education. If you are unsure whether this is right for you, please ask a qualified professional.</p>
        </section>
      ) : (
        <>
          {lesson.objectives.length > 0 && (
            <section aria-labelledby="objectives">
              <h2 id="objectives" className="text-3xl text-aubergine">What you will learn</h2>
              <ul className="mt-4 grid gap-2">{lesson.objectives.map((o) => <li key={o} className="flex gap-3"><span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-plum" />{o}</li>)}</ul>
            </section>
          )}
          {lesson.precautions.length > 0 && (
            <section aria-labelledby="precautions" className="rounded-[var(--radius-card)] border border-terracotta/50 bg-terracotta-soft/50 p-6">
              <h2 id="precautions" className="font-sans text-base font-semibold text-[#5c2b1f]">Before you begin</h2>
              <ul className="mt-3 grid gap-2 text-sm text-[#5c2b1f]">{lesson.precautions.map((p) => <li key={p}>{p}</li>)}</ul>
              <p className="mt-3 text-sm text-[#5c2b1f]">You can stop at any time. Discomfort is never something you need to push through.</p>
            </section>
          )}
          {hasMedia && (
            <section aria-label="Lesson media">
              <MediaPlayer slug={lesson.slug} kind={kind} durationSec={lesson.durationMin * 60} chapters={lesson.chapters} initialPosition={record?.status === "started" ? record.positionSec : 0} captionText={lesson.transcript} />
            </section>
          )}
          {lesson.body && (
            <section aria-labelledby="content" className="prose-sensa max-w-3xl">
              <h2 id="content" className="text-3xl text-aubergine">{hasMedia ? "Notes" : "Lesson"}</h2>
              {lesson.body.split("\n\n").map((para, i) => <p key={i} className="whitespace-pre-line">{para}</p>)}
            </section>
          )}
          {hasMedia && (
            <details className="max-w-3xl rounded-2xl border border-line bg-white p-5">
              <summary className="font-medium">Transcript</summary>
              <p className="mt-3 whitespace-pre-line text-muted">{lesson.transcript}</p>
            </details>
          )}
          {lesson.takeaways.length > 0 && (
            <section aria-labelledby="takeaways" className="rounded-[var(--radius-card)] bg-lavender-soft/60 p-6">
              <h2 id="takeaways" className="text-3xl text-aubergine">Key takeaways</h2>
              <ul className="mt-3 grid gap-2">{lesson.takeaways.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
          )}
          <section aria-labelledby="refs" className="max-w-3xl">
            <h2 id="refs" className="text-2xl text-aubergine">References</h2>
            {lesson.references.length ? (
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted">
                {lesson.references.map((r) => <li key={r.citation}>{r.url ? <a href={r.url} className="underline" rel="noopener noreferrer" target="_blank">{r.citation}</a> : r.citation}</li>)}
              </ol>
            ) : <p className="mt-2 text-sm text-muted">References will be added by the authoring expert and verified by the clinical reviewer before publication.</p>}
          </section>
          <div className="flex flex-wrap gap-3">
            <SaveButton lessonId={lesson.id} saved={saved.includes(lesson.id)} />
            <MarkViewedButton slug={lesson.slug} viewed={record?.status === "viewed"} />
          </div>
          {routines.length > 0 && (
            <form action={addToRoutineAction} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="lessonId" value={lesson.id} />
              <label className="text-sm">
                <span className="block font-medium">Add to a routine</span>
                <select name="routineId" className="mt-1.5 min-h-11 rounded-xl border border-line bg-white px-3">
                  {routines.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </label>
              <Button type="submit" variant="ghost">Add</Button>
            </form>
          )}
        </>
      )}

      <ReportConcern lessonId={lesson.id} />

      {relatedLessons.length > 0 && (
        <section aria-labelledby="related">
          <h2 id="related" className="text-3xl text-aubergine">Related lessons</h2>
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedLessons.map((l) => <li key={l.id}><LessonCard lesson={l} href={`${base}/${l.slug}`} compact /></li>)}
          </ul>
        </section>
      )}
    </article>
  );
}
