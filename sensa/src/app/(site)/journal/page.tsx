import type { Metadata } from "next";
import Link from "next/link";
import { listLessons } from "@/lib/services/content";
import { PageHero } from "@/components/site/PageHero";
import { Container, EmptyState } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export const metadata: Metadata = { title: "Journal", description: "Clinically reviewed articles about pelvic health, sexual pain, pleasure and intimacy.", alternates: { canonical: "/journal" } };

export default async function JournalPage() {
  const articles = await listLessons({ channel: "journal" });
  return (
    <>
      <PageHero eyebrow="Journal" title="Articles, carefully reviewed." intro="Every article shows its author, clinical reviewer, review date and references." theme="terracotta" />
      <Container className="py-16">
        {articles.length === 0 ? <EmptyState title="Articles are on their way">Our first articles are being written and clinically reviewed.</EmptyState> : (
          <ul className="grid gap-4 md:grid-cols-2">
            {articles.map((a) => (
              <li key={a.id} className="rounded-[var(--radius-card)] border border-line bg-white p-6">
                <div className="flex flex-wrap gap-2">{a.topic && <Badge tone="plum">{a.topic.replace(/-/g, " ")}</Badge>}{a.isDraftPreview && <Badge tone="warn">Draft outline</Badge>}</div>
                <h2 className="mt-3 text-3xl text-aubergine"><Link href={`/journal/${a.slug}`}>{a.title}</Link></h2>
                <p className="mt-2 text-sm text-muted">{a.summary}</p>
                <p className="mt-3 text-xs text-muted">{a.durationMin} min read · {a.expert?.specialty ?? "Editorial team"}</p>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
