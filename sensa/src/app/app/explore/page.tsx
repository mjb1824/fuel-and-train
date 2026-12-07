import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/guards";
import { listCollections, listLessons } from "@/lib/services/content";
import { PageTitle } from "@/components/app/AppShell";
import { OrganicArt } from "@/components/ui/Art";
import { LessonGrid } from "@/components/lesson/LessonCard";
import { EmptyState } from "@/components/ui/Card";
import { FORMAT_LABELS, type ContentFormat } from "@/lib/types";

export const metadata: Metadata = { title: "Explore" };

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ q?: string; format?: string; max?: string }> }) {
  const s = await requireSession();
  const sp = await searchParams;
  const collections = (await listCollections()).filter((c) => c.audience === "member" || s.isPremium);
  const searching = Boolean(sp.q || sp.format || sp.max);
  const format = sp.format && sp.format in FORMAT_LABELS ? (sp.format as ContentFormat) : undefined;
  const results = searching ? await listLessons({ query: sp.q?.slice(0, 80), format, maxMinutes: Number(sp.max) || undefined }) : [];
  const locked = new Set(results.filter((l) => l.accessTier === "premium" && !s.isPremium).map((l) => l.id));
  return (
    <>
      <PageTitle eyebrow="Explore" title="The library" intro="Twelve collections of short lessons, guided audio and masterclasses." />
      {/* Search runs on the server and is never sent to analytics. */}
      <form role="search" className="mb-10 grid gap-3 rounded-3xl bg-cream p-4 sm:grid-cols-[1fr_auto_auto_auto]">
        <label className="sr-only" htmlFor="q">Search lessons</label>
        <input id="q" name="q" defaultValue={sp.q} placeholder="Search lessons" className="min-h-11 rounded-full border border-line bg-white px-4" />
        <label className="sr-only" htmlFor="format">Format</label>
        <select id="format" name="format" defaultValue={sp.format ?? ""} className="min-h-11 rounded-full border border-line bg-white px-4">
          <option value="">Any format</option>
          {Object.entries(FORMAT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <label className="sr-only" htmlFor="max">Time available</label>
        <select id="max" name="max" defaultValue={sp.max ?? ""} className="min-h-11 rounded-full border border-line bg-white px-4">
          <option value="">Any length</option><option value="5">5 min or less</option><option value="10">10 min or less</option><option value="15">15 min or less</option>
        </select>
        <button className="min-h-11 rounded-full bg-aubergine px-5 text-sm font-semibold text-white">Search</button>
      </form>
      {searching ? (
        results.length ? <LessonGrid lessons={results} lockedIds={locked} /> : <EmptyState title="No lessons found">Try a different word or format.</EmptyState>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c, i) => (
            <li key={c.id}>
              <Link href={`/app/explore/${c.id}`} className="group block overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-soft)]">
                <div className="aspect-[5/2]"><OrganicArt theme={c.theme} seed={i + 3} variant={(["blobs", "arches", "waves"] as const)[i % 3]} /></div>
                <div className="p-5">
                  <p className="font-display text-2xl text-aubergine">{c.title}</p>
                  <p className="mt-1 text-sm text-muted">{c.description}</p>
                  <p className="mt-3 text-xs text-muted">{c.lessonCount} items</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
