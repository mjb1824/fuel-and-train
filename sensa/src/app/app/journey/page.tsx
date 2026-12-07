import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/guards";
import { getProgram } from "@/lib/services/content";
import { getProgress } from "@/lib/services/member";
import { flagshipProgram } from "@/content/program";
import { PageTitle } from "@/components/app/AppShell";

export const metadata: Metadata = { title: "Journey" };

export default async function JourneyPage() {
  const s = await requireSession();
  const program = await getProgram(flagshipProgram.id);
  if (!program) notFound();
  const viewed = new Set((await getProgress(s.userId)).filter((p) => p.status === "viewed").map((p) => p.lessonId));
  return (
    <>
      <PageTitle eyebrow="Your journey" title={program.title} intro={<>{program.description} <strong className="font-medium text-ink">This is an educational framework, not a treatment protocol.</strong></>} />
      <ol className="relative grid gap-4 before:absolute before:bottom-6 before:left-7 before:top-6 before:w-px before:bg-line">
        {program.weeks.map((w) => {
          const done = w.lessons.filter((l) => viewed.has(l.id)).length;
          return (
            <li key={w.id} className="relative">
              <Link href={`/app/journey/${w.week}`} className="flex gap-5 rounded-3xl border border-line bg-white p-5 transition hover:border-plum">
                <span className={`relative z-10 grid size-14 shrink-0 place-items-center rounded-full font-display text-2xl ${done === w.lessons.length && done > 0 ? "bg-sage text-ink" : "bg-lavender-soft text-aubergine"}`}>{w.week}</span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-plum">Week {w.week}</span>
                  <span className="block font-display text-2xl text-aubergine">{w.title}</span>
                  <span className="mt-1 block text-sm text-muted">{w.summary}</span>
                  <span className="mt-2 block text-xs text-muted">{done} of {w.lessons.length} explored</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="mt-8 text-sm text-muted">Every week is open. Pause, repeat, skip or revisit any module — nothing unlocks or expires because of the calendar.</p>
    </>
  );
}
