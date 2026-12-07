import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/guards";
import { getProgram } from "@/lib/services/content";
import { getProgress } from "@/lib/services/member";
import { flagshipProgram } from "@/content/program";
import { PageTitle } from "@/components/app/AppShell";
import { LessonCard } from "@/components/lesson/LessonCard";

export const metadata: Metadata = { title: "Journey week" };

const ROLE_LABEL: Record<string, string> = { main: "Main lesson", supporting: "Supporting lesson", activity: "Optional guided activity", audio: "Audio session", reading: "Further reading" };

export default async function WeekPage({ params }: { params: Promise<{ week: string }> }) {
  const { week } = await params;
  const s = await requireSession();
  const program = await getProgram(flagshipProgram.id);
  const w = program?.weeks.find((x) => String(x.week) === week);
  if (!program || !w) notFound();
  const viewed = new Set((await getProgress(s.userId)).filter((p) => p.status === "viewed").map((p) => p.lessonId));
  const prev = program.weeks.find((x) => x.week === w.week - 1);
  const next = program.weeks.find((x) => x.week === w.week + 1);
  return (
    <>
      <p className="text-sm"><Link href="/app/journey" className="text-plum underline underline-offset-2">← All weeks</Link></p>
      <PageTitle eyebrow={`Week ${w.week}`} title={w.title} intro={w.summary} />
      <ul className="grid gap-6 sm:grid-cols-2">
        {w.lessons.map((l) => (
          <li key={l.id}>
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-plum">{ROLE_LABEL[l.role] ?? l.role}{viewed.has(l.id) && <span className="text-success">· ✓ explored</span>}</p>
            <LessonCard lesson={l} />
          </li>
        ))}
      </ul>
      {w.reflectionPrompt && (
        <section aria-labelledby="reflect" className="mt-10 rounded-[var(--radius-card)] bg-lavender-soft/60 p-6">
          <h2 id="reflect" className="text-3xl text-aubergine">A reflection, if you would like</h2>
          <p className="mt-2 text-lg">{w.reflectionPrompt}</p>
          <p className="mt-2 text-sm text-muted">Reflections are for you alone. Write them wherever feels private — we do not ask you to type them here.</p>
        </section>
      )}
      <section aria-labelledby="summary" className="mt-6 rounded-[var(--radius-card)] border border-line bg-white p-6">
        <h2 id="summary" className="text-2xl text-aubergine">Weekly summary</h2>
        <p className="mt-2 text-muted">{w.lessons.filter((l) => viewed.has(l.id)).length} of {w.lessons.length} items explored. That is completely fine, whatever the number. <Link href="/app/progress#check-in" className="text-plum underline">Optional check-in</Link>.</p>
      </section>
      <nav aria-label="Weeks" className="mt-8 flex justify-between text-sm">
        {prev ? <Link href={`/app/journey/${prev.week}`} className="text-plum underline">← Week {prev.week}</Link> : <span />}
        {next && <Link href={`/app/journey/${next.week}`} className="text-plum underline">Week {next.week} →</Link>}
      </nav>
    </>
  );
}
