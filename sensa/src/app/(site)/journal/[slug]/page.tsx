import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLesson, listLessons } from "@/lib/services/content";
import { brand } from "@/config/brand";
import { Container } from "@/components/ui/Card";
import { DraftNotice } from "@/components/lesson/DraftNotice";
import { ButtonLink } from "@/components/ui/Button";

const fmt = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(d) : "Not yet reviewed");

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await getLesson((await params).slug);
  if (!a || a.channel !== "journal") return {};
  return {
    title: a.title, description: a.summary, alternates: { canonical: `/journal/${a.slug}` },
    openGraph: { type: "article", title: a.title, description: a.summary },
    robots: a.isDraftPreview ? { index: false, follow: false } : undefined,
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const a = await getLesson((await params).slug);
  if (!a || a.channel !== "journal") notFound();
  const sections = a.body.split("\n\n");
  const related = (await listLessons({ channel: "journal" })).filter((x) => x.id !== a.id && x.topic === a.topic).slice(0, 3);
  const headings = ["Introduction", "Key concepts", "What this means in everyday life", "When to speak with a professional"];
  return (
    <Container className="py-16">
      <article className="mx-auto max-w-3xl">
        <p className="eyebrow">Journal{a.topic ? ` · ${a.topic.replace(/-/g, " ")}` : ""}</p>
        <h1 className="mt-3 text-5xl text-aubergine sm:text-6xl">{a.title}</h1>
        <p className="mt-4 text-lg text-muted">{a.summary}</p>
        <dl className="mt-6 grid gap-3 border-y border-line py-4 text-sm sm:grid-cols-3">
          <div><dt className="text-muted">Author</dt><dd>{a.expert?.name ?? "SENSA editorial team"}</dd></div>
          <div><dt className="text-muted">Clinical reviewer</dt><dd>{a.reviewer ? `${a.reviewer.name}${a.reviewer.credentials.length ? `, ${a.reviewer.credentials.join(", ")}` : ""}` : "Awaiting review"}</dd></div>
          <div><dt className="text-muted">Last reviewed</dt><dd>{fmt(a.lastReviewedAt)}</dd></div>
        </dl>
        {a.isDraftPreview && <div className="mt-6"><DraftNotice /></div>}
        <nav aria-label="Table of contents" className="mt-8 rounded-2xl bg-cream p-5">
          <h2 className="font-sans text-sm font-semibold">On this page</h2>
          <ol className="mt-2 grid gap-1 text-sm">{headings.map((h, i) => <li key={h}><a href={`#s${i}`} className="text-plum underline">{h}</a></li>)}</ol>
        </nav>
        <div className="prose-sensa mt-8">
          {sections.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
          {headings.map((h, i) => (
            <section key={h} aria-labelledby={`s${i}`}><h2 id={`s${i}`} className="mt-8 text-3xl text-aubergine">{h}</h2><p className="text-muted">[Section to be written and clinically reviewed.]</p></section>
          ))}
        </div>
        <section aria-labelledby="refs" className="mt-10"><h2 id="refs" className="text-2xl text-aubergine">References</h2>
          {a.references.length ? <ol className="mt-2 list-decimal pl-5 text-sm">{a.references.map((r) => <li key={r.citation}>{r.citation}</li>)}</ol> : <p className="mt-2 text-sm text-muted">References will be added and verified before publication.</p>}
        </section>
        <div className="mt-12 rounded-[var(--radius-card)] bg-aubergine p-8 text-cream on-dark">
          <p className="font-display text-3xl text-white">Keep learning, privately.</p>
          <div className="mt-4"><ButtonLink href="/register" variant="light">Create a free {brand.name} account</ButtonLink></div>
        </div>
        {related.length > 0 && (
          <section className="mt-12"><h2 className="text-3xl text-aubergine">Related articles</h2>
            <ul className="mt-3 grid gap-2">{related.map((r) => <li key={r.id}><Link href={`/journal/${r.slug}`} className="text-plum underline">{r.title}</Link></li>)}</ul>
          </section>
        )}
      </article>
      {!a.isDraftPreview && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org", "@type": "MedicalWebPage", headline: a.title, description: a.summary, inLanguage: "en",
          lastReviewed: a.lastReviewedAt?.toISOString(), reviewedBy: a.reviewer ? { "@type": "Person", name: a.reviewer.name } : undefined,
          author: a.expert ? { "@type": "Person", name: a.expert.name } : { "@type": "Organization", name: brand.name },
        }).replace(/</g, "\\u003c") }} />
      )}
    </Container>
  );
}
