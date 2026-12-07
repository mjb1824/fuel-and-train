import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { legalDocs } from "@/content/legal";
import { Container } from "@/components/ui/Card";

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }): Promise<Metadata> {
  const { doc } = await params;
  const d = legalDocs.find((x) => x.slug === doc);
  return d ? { title: d.title, alternates: { canonical: `/legal/${d.slug}` } } : {};
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const d = legalDocs.find((x) => x.slug === doc);
  if (!d) notFound();
  return (
    <Container className="py-16">
      <article className="mx-auto max-w-3xl">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-2 text-5xl text-aubergine">{d.title}</h1>
        <p className="mt-2 text-sm text-muted">{d.updated}</p>
        <p role="note" className="mt-6 rounded-2xl bg-terracotta-soft p-4 text-sm text-[#5c2b1f]">Draft document prepared for review by qualified legal counsel. It is not final and makes no claim of compliance with any specific regulation.</p>
        {d.sections.map((s) => (
          <section key={s.h} className="mt-10">
            <h2 className="text-3xl text-aubergine">{s.h}</h2>
            {s.p.length > 1 ? <ul className="mt-3 grid list-disc gap-2 pl-5 text-muted">{s.p.map((p) => <li key={p}>{p}</li>)}</ul> : <p className="mt-3 text-muted">{s.p[0]}</p>}
          </section>
        ))}
      </article>
    </Container>
  );
}
