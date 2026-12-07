import type { Metadata } from "next";
import { getProgram, listCollections, listLessons } from "@/lib/services/content";
import { flagshipProgram } from "@/content/program";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { FORMAT_LABELS } from "@/lib/types";

export const metadata: Metadata = { title: "Programmes & collections", description: "The 12-week learning journey and twelve content collections.", alternates: { canonical: "/programs" } };

export default async function ProgramsPage() {
  const [program, collections, lessons] = await Promise.all([getProgram(flagshipProgram.id), listCollections(), listLessons()]);
  return (
    <>
      <PageHero eyebrow="Programmes" title="Structured, flexible, yours." intro="A flagship 12-week learning journey, and twelve collections to explore freely. Lesson outlines are shown; full lessons open to members once clinically reviewed." />
      <Container className="py-16">
        <h2 className="text-4xl text-aubergine">{program?.title}</h2>
        <p className="mt-3 max-w-2xl text-muted">{program?.description} An educational framework, not a treatment protocol.</p>
        <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {program?.weeks.map((w) => (
            <li key={w.id} className="rounded-3xl border border-line bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-plum">Week {w.week}</p>
              <h3 className="mt-1 text-2xl text-aubergine">{w.title}</h3>
              <p className="mt-1 text-sm text-muted">{w.summary}</p>
            </li>
          ))}
        </ol>
        <h2 className="mt-20 text-4xl text-aubergine">Collections</h2>
        <ul className="mt-8 grid gap-5 md:grid-cols-2">
          {collections.map((c) => {
            const items = lessons.filter((l) => l.collectionId === c.id);
            return (
              <li key={c.id} className="rounded-[var(--radius-card)] border border-line bg-white p-6">
                <h3 className="text-3xl text-aubergine">{c.title}</h3>
                <p className="mt-1 text-muted">{c.description}</p>
                <ul className="mt-4 grid gap-1 text-sm">
                  {items.slice(0, 6).map((l) => <li key={l.id} className="flex justify-between gap-3 border-t border-line/60 py-1.5"><span>{l.title}</span><span className="shrink-0 text-muted">{FORMAT_LABELS[l.format]} · {l.durationMin} min</span></li>)}
                </ul>
                {items.length > 6 && <p className="mt-2 text-sm text-muted">and {items.length - 6} more</p>}
              </li>
            );
          })}
        </ul>
        <div className="mt-12"><ButtonLink href="/register">Start free</ButtonLink></div>
      </Container>
    </>
  );
}
