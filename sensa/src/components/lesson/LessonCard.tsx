import Link from "next/link";
import { FORMAT_LABELS, type LessonView } from "@/lib/types";
import { OrganicArt } from "@/components/ui/Art";
import { Badge } from "@/components/ui/Badge";

const themeByCollection: Record<string, string> = {
  understand: "lavender", "breathe-relax": "sage", "pelvic-floor": "terracotta", move: "sage", "massage-release": "plum",
  "dilator-education": "cream", "mind-pain": "lavender", sensation: "terracotta", pleasure: "plum", intimacy: "terracotta",
  "partner-academy": "sage", "difficult-days": "cream",
};

export function lessonHref(l: LessonView, base = "/app/lesson") {
  return l.channel === "journal" ? `/journal/${l.slug}` : `${base}/${l.slug}`;
}

export function LessonCard({ lesson, href, showStatus = true, compact = false, locked = false }: { lesson: LessonView; href?: string; showStatus?: boolean; compact?: boolean; locked?: boolean }) {
  const variants = ["blobs", "arches", "waves"] as const;
  const seed = lesson.slug.length + lesson.title.length;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line/70 bg-white shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:shadow-lg motion-reduce:hover:translate-y-0">
      {!compact && (
        <div className="relative aspect-[16/9] overflow-hidden">
          <OrganicArt theme={themeByCollection[lesson.collectionId ?? ""] ?? "lavender"} seed={seed} variant={variants[seed % 3]} />
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <Badge tone="neutral" className="bg-white/90">{FORMAT_LABELS[lesson.format]}</Badge>
            {lesson.accessTier === "free" && <Badge tone="sage">Free</Badge>}
          </div>
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        {lesson.collectionTitle && <p className="eyebrow">{lesson.collectionTitle}</p>}
        <h3 className="mt-1.5 font-display text-2xl leading-tight text-aubergine">
          <Link href={href ?? lessonHref(lesson)} className="after:absolute after:inset-0 focus-visible:outline-none">
            {lesson.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm text-muted">{lesson.summary}</p>
        <dl className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-muted">
          <div><dt className="sr-only">Duration</dt><dd>{lesson.durationMin} min</dd></div>
          <span aria-hidden="true">·</span>
          <div><dt className="sr-only">Level</dt><dd className="capitalize">{lesson.difficulty}</dd></div>
          {lesson.expert && (
            <>
              <span aria-hidden="true">·</span>
              <div><dt className="sr-only">Instructor</dt><dd>{lesson.expert.specialty}{lesson.expert.isPlaceholder ? " (placeholder)" : ""}</dd></div>
            </>
          )}
        </dl>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {showStatus && lesson.isDraftPreview && <Badge tone="warn">Draft — not clinically reviewed</Badge>}
          {lesson.hasPrerequisites && <Badge tone="plum">Has safety prerequisites</Badge>}
          {lesson.isGentle && <Badge tone="sage">Gentle</Badge>}
          {locked && <Badge tone="dark">Premium</Badge>}
        </div>
      </div>
    </article>
  );
}

export function LessonGrid({ lessons, base, lockedIds }: { lessons: LessonView[]; base?: string; lockedIds?: Set<string> }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {lessons.map((l) => (
        <li key={l.id}><LessonCard lesson={l} href={base ? lessonHref(l, base) : undefined} locked={lockedIds?.has(l.id)} /></li>
      ))}
    </ul>
  );
}
