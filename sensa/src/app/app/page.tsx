import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/guards";
import { getProgress, getHealthInterests, getPreferences, listSaved, suggestedLessons } from "@/lib/services/member";
import { listLessons, listCollections } from "@/lib/services/content";
import { isEnabled } from "@/lib/services/admin";
import { flagshipProgram } from "@/content/program";
import { ButtonLink } from "@/components/ui/Button";
import { LessonCard } from "@/components/lesson/LessonCard";
import { EmptyState } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage() {
  const s = await requireSession();
  const [progress, savedIds, interests, prefs, all, collections, checkinOn] = await Promise.all([
    getProgress(s.userId), listSaved(s.userId), getHealthInterests(s.userId), getPreferences(s.userId), listLessons(), listCollections(), isEnabled("wellbeing_checkin"),
  ]);
  const byId = new Map(all.map((l) => [l.id, l]));
  const inProgress = progress.filter((p) => p.status === "started").map((p) => ({ p, l: byId.get(p.lessonId) })).filter((x) => x.l);
  const recent = progress.filter((p) => p.status === "viewed").slice(0, 3).map((p) => byId.get(p.lessonId)).filter(Boolean);
  const saved = savedIds.map((id) => byId.get(id)).filter(Boolean).slice(0, 3);
  const viewed = new Set(progress.map((p) => p.lessonId));
  const suggestions = (await suggestedLessons(interests?.goals ?? [], prefs.timePref, 8)).filter((l) => !viewed.has(l.id)).slice(0, 3);
  const relax = all.find((l) => l.format === "guided_audio" && l.isGentle && !viewed.has(l.id)) ?? all.find((l) => l.format === "guided_audio");
  const masterclasses = all.filter((l) => l.format === "masterclass").slice(0, 3);
  const unexplored = collections.filter((c) => c.audience === "member" && !all.some((l) => l.collectionId === c.id && viewed.has(l.id)));
  const newCollection = unexplored[new Date().getDate() % Math.max(unexplored.length, 1)];

  return (
    <div className="grid gap-12">
      <section aria-labelledby="hello">
        <p className="eyebrow">Today{s.displayName ? ` · Hello, ${s.displayName}` : ""}</p>
        <h1 id="hello" className="mt-1 max-w-2xl text-4xl text-aubergine sm:text-5xl">Welcome back. What feels right for you today?</h1>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/app/gentle">I would like something gentle today</ButtonLink>
          <ButtonLink href="/app/journey" variant="secondary">Open my journey</ButtonLink>
        </div>
        <p className="mt-4 text-sm text-muted">Everything here is optional. There are no streaks, and nothing is ever overdue.</p>
      </section>

      {inProgress.length > 0 && (
        <section aria-labelledby="continue">
          <h2 id="continue" className="text-3xl text-aubergine">Continue your journey</h2>
          <ul className="mt-5 grid gap-3">
            {inProgress.slice(0, 2).map(({ p, l }) => (
              <li key={l!.id}>
                <Link href={`/app/lesson/${l!.slug}`} className="flex items-center gap-5 rounded-3xl border border-line bg-white p-5 hover:border-plum">
                  <span className="grid size-14 shrink-0 place-items-center rounded-full bg-lavender-soft font-display text-xl text-aubergine" aria-hidden="true">▶</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-2xl text-aubergine">{l!.title}</span>
                    <span className="text-sm text-muted">Resume from {Math.floor(p.positionSec / 60)}:{String(p.positionSec % 60).padStart(2, "0")} · {l!.durationMin} min</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="suggested">
        <div className="flex items-end justify-between gap-4">
          <h2 id="suggested" className="text-3xl text-aubergine">Suggested for you</h2>
          <Link href="/app/profile/privacy" className="text-sm text-plum underline underline-offset-2">Why these?</Link>
        </div>
        <p className="mt-1 text-sm text-muted">{interests ? "Based on the interests you chose. Not a diagnosis or treatment plan." : "A gentle starting point. Save your interests in Privacy settings for more personal suggestions."}</p>
        <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {suggestions.map((l) => <li key={l.id}><LessonCard lesson={l} /></li>)}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {relax && (
          <section aria-labelledby="relax" className="rounded-[var(--radius-card)] bg-sage-soft p-6">
            <p className="eyebrow !text-success">A short relaxation</p>
            <h2 id="relax" className="mt-2 text-3xl text-aubergine">{relax.title}</h2>
            <p className="mt-2 text-muted">{relax.summary}</p>
            <div className="mt-5"><ButtonLink href={`/app/lesson/${relax.slug}`} variant="secondary">Listen · {relax.durationMin} min</ButtonLink></div>
          </section>
        )}
        {checkinOn && (
          <section aria-labelledby="checkin" className="rounded-[var(--radius-card)] bg-lavender-soft/60 p-6">
            <p className="eyebrow !text-aubergine">Optional</p>
            <h2 id="checkin" className="mt-2 text-3xl text-aubergine">How are you, today?</h2>
            <p className="mt-2 text-muted">A private, one-minute reflection. Skip any question, or skip it entirely.</p>
            <div className="mt-5"><ButtonLink href="/app/progress#check-in" variant="secondary">Check in</ButtonLink></div>
          </section>
        )}
      </div>

      <section aria-labelledby="recent">
        <h2 id="recent" className="text-3xl text-aubergine">Recently viewed</h2>
        {recent.length ? (
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{recent.map((l) => <li key={l!.id}><LessonCard lesson={l!} compact /></li>)}</ul>
        ) : <div className="mt-5"><EmptyState title="Nothing yet">Lessons you open will appear here. You can clear this history at any time.</EmptyState></div>}
      </section>

      <section aria-labelledby="saved-h">
        <div className="flex items-end justify-between"><h2 id="saved-h" className="text-3xl text-aubergine">Saved</h2><Link href="/app/saved" className="text-sm text-plum underline underline-offset-2">All saved</Link></div>
        {saved.length ? (
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{saved.map((l) => <li key={l!.id}><LessonCard lesson={l!} compact /></li>)}</ul>
        ) : <div className="mt-5"><EmptyState title="Nothing saved yet">Use “Save” on any lesson to keep it close.</EmptyState></div>}
      </section>

      <section aria-labelledby="mc">
        <h2 id="mc" className="text-3xl text-aubergine">Upcoming masterclasses</h2>
        <p className="mt-1 text-sm text-muted">In production with the expert team. They appear in your library once clinically reviewed.</p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {masterclasses.map((m) => (
            <li key={m.id} className="rounded-3xl border border-line bg-white p-5">
              <Badge tone="plum">Masterclass · {m.durationMin} min</Badge>
              <p className="mt-3 font-display text-2xl text-aubergine"><Link href={`/app/lesson/${m.slug}`}>{m.title}</Link></p>
              <p className="mt-1 text-sm text-muted">{m.expert?.specialty}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {newCollection && (
          <section aria-labelledby="new" className="rounded-[var(--radius-card)] border border-line bg-white p-6">
            <p className="eyebrow">Explore something new</p>
            <h2 id="new" className="mt-2 text-3xl text-aubergine">{newCollection.title}</h2>
            <p className="mt-2 text-muted">{newCollection.description}</p>
            <div className="mt-5"><ButtonLink href={`/app/explore/${newCollection.id}`} variant="secondary">Open collection</ButtonLink></div>
          </section>
        )}
        <section aria-labelledby="support" className="rounded-[var(--radius-card)] bg-cream p-6">
          <p className="eyebrow">Support</p>
          <h2 id="support" className="mt-2 text-3xl text-aubergine">You do not have to do this alone</h2>
          <p className="mt-2 text-muted">How to find a specialist, prepare for appointments, and where to get emotional support.</p>
          <div className="mt-5"><ButtonLink href="/app/support" variant="secondary">Support resources</ButtonLink></div>
        </section>
      </div>
      <p className="text-xs text-muted">Programme: {flagshipProgram.title}</p>
    </div>
  );
}
