import type { Metadata } from "next";
import Link from "next/link";
import { hubs } from "@/content/hubs";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";
import { OrganicArt } from "@/components/ui/Art";

export const metadata: Metadata = { title: "Education hubs", description: "Shame-free education about vulvar pain, painful sex, the pelvic floor, vaginismus and pleasure.", alternates: { canonical: "/learn" } };

export default function LearnIndex() {
  return (
    <>
      <PageHero eyebrow="Learn" title="Education hubs" intro="Start with a topic. If you are not sure what is causing your symptoms, that is common — these hubs explain the language professionals use, and when to seek an assessment." />
      <Container className="py-16">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {hubs.map((h, i) => (
            <li key={h.slug}>
              <Link href={`/learn/${h.slug}`} className="block overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-soft)]">
                <div className="aspect-[5/2]"><OrganicArt theme={h.theme} seed={i + 11} /></div>
                <div className="p-5"><h2 className="text-3xl text-aubergine">{h.title}</h2><p className="mt-1 line-clamp-3 text-sm text-muted">{h.metaDescription}</p></div>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
