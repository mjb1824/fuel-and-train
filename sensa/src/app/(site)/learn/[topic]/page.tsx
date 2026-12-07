import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getHub, hubs } from "@/content/hubs";
import { brand } from "@/config/brand";
import { getLessonsBySlugs } from "@/lib/services/content";
import { draftPreviewEnabled } from "@/lib/env";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { DraftNotice } from "@/components/lesson/DraftNotice";
import { LessonCard } from "@/components/lesson/LessonCard";

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }): Promise<Metadata> {
  const hub = getHub((await params).topic);
  if (!hub) return {};
  return { title: hub.metaTitle, description: hub.metaDescription, alternates: { canonical: `/learn/${hub.slug}` }, openGraph: { title: hub.metaTitle, description: hub.metaDescription } };
}

export default async function HubPage({ params }: { params: Promise<{ topic: string }> }) {
  const hub = getHub((await params).topic);
  if (!hub) notFound();
  const items = await getLessonsBySlugs([...hub.relatedLessons, ...hub.relatedArticles]);
  const lessons = hub.relatedLessons.map((s) => items.get(s)).filter((l) => l !== undefined);
  const articles = hub.relatedArticles.map((s) => items.get(s)).filter((l): l is NonNullable<typeof l> => l !== undefined && (!l.isDraftPreview || draftPreviewEnabled));
  return (
    <>
      <PageHero eyebrow={hub.eyebrow} title={hub.title} intro={hub.intro} theme={hub.theme} />
      <Container className="grid gap-12 py-16 lg:grid-cols-[1fr_20rem]">
        <div>
          <DraftNotice kind="hub" />
          <h2 className="mt-10 text-4xl text-aubergine">In this hub</h2>
          <ol className="mt-6 grid gap-3">
            {hub.outline.map((o, i) => (
              <li key={o} className="flex gap-4 rounded-2xl border border-line bg-white p-5">
                <span className="font-display text-3xl text-lavender" aria-hidden="true">{i + 1}</span>
                <div><h3 className="font-sans text-lg font-medium text-ink">{o}</h3><p className="mt-1 text-sm text-muted">Section to be written by a qualified author and clinically reviewed.</p></div>
              </li>
            ))}
          </ol>
          <h2 className="mt-14 text-4xl text-aubergine">Related lessons</h2>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2">
            {lessons.map((l) => <li key={l.id}><LessonCard lesson={l} href="/register" /></li>)}
          </ul>
          {articles.length > 0 && (
            <>
              <h2 className="mt-14 text-4xl text-aubergine">From the journal</h2>
              <ul className="mt-6 grid gap-3">{articles.map((a) => <li key={a.id}><Link href={`/journal/${a.slug}`} className="text-lg text-plum underline underline-offset-2">{a.title}</Link></li>)}</ul>
            </>
          )}
        </div>
        <aside className="grid content-start gap-5">
          <div className="rounded-[var(--radius-card)] bg-cream p-6">
            <h2 className="font-sans text-base font-semibold">When to seek professional assessment</h2>
            <p className="mt-2 text-sm text-muted">If your symptoms are new, severe, changing, or have not been assessed, please see a doctor or qualified specialist. {brand.name} cannot diagnose or treat.</p>
          </div>
          <div className="rounded-[var(--radius-card)] bg-aubergine p-6 text-cream on-dark">
            <p className="font-display text-2xl text-white">Learn at your own pace</p>
            <p className="mt-2 text-sm text-cream/85">Free account. Private by default.</p>
            <div className="mt-4"><ButtonLink href="/register" variant="light">Create a free account</ButtonLink></div>
          </div>
          <nav aria-label="Other hubs" className="rounded-[var(--radius-card)] border border-line bg-white p-6">
            <h2 className="font-sans text-base font-semibold">Other topics</h2>
            <ul className="mt-2 grid gap-1 text-sm">{hubs.filter((h) => h.slug !== hub.slug).map((h) => <li key={h.slug}><Link href={`/learn/${h.slug}`} className="text-plum underline">{h.title}</Link></li>)}</ul>
          </nav>
        </aside>
      </Container>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebPage", name: hub.metaTitle, description: hub.metaDescription, inLanguage: "en" }).replace(/</g, "\\u003c") }} />
    </>
  );
}

