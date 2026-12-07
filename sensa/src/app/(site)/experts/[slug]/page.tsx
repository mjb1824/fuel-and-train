import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExpert } from "@/lib/services/admin";
import { listLessons } from "@/lib/services/content";
import { draftPreviewEnabled } from "@/lib/env";
import { Container } from "@/components/ui/Card";
import { OrganicArt } from "@/components/ui/Art";
import { Badge } from "@/components/ui/Badge";
import { DraftNotice } from "@/components/lesson/DraftNotice";
import { FORMAT_LABELS } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = await getExpert((await params).slug);
  return e ? { title: e.name, description: e.title, alternates: { canonical: `/experts/${e.slug}` }, robots: e.isPlaceholder ? { index: false } : undefined } : {};
}

export default async function ExpertPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = await getExpert((await params).slug);
  if (!e || (e.isPlaceholder && !draftPreviewEnabled)) notFound();
  const lessons = (await listLessons({ channel: "any" })).filter((l) => l.expert?.id === e.id);
  const masterclasses = lessons.filter((l) => l.format === "masterclass");
  return (
    <Container className="py-16">
      {e.isPlaceholder && <div className="mb-8"><DraftNotice kind="profile" /></div>}
      <div className="grid gap-10 lg:grid-cols-[22rem_1fr]">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)]">
          <OrganicArt theme={e.theme} seed={e.slug.length} variant="arches" />
          <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs text-muted">Professional photograph placeholder</span>
        </div>
        <div>
          <p className="eyebrow">{e.specialty}</p>
          <h1 className="mt-2 text-5xl text-aubergine">{e.name}</h1>
          <p className="mt-2 text-lg text-muted">{e.title}{e.country ? ` · ${e.country}` : ""}</p>
          <p className="mt-6 max-w-2xl">{e.bio}</p>
          <dl className="mt-8 grid gap-6 sm:grid-cols-2">
            <div>
              <dt className="font-semibold">Credentials</dt>
              <dd className="mt-2 grid gap-1.5">{e.credentials.map((c) => <span key={c.id} className="flex items-center gap-2 text-sm">{c.label} {c.verified ? <Badge tone="sage">Verified</Badge> : <Badge>Not verified</Badge>}</span>)}</dd>
            </div>
            <div><dt className="font-semibold">Disclosures</dt><dd className="mt-2 text-sm text-muted">{e.disclosures || "None declared."}</dd></div>
            {e.website && <div><dt className="font-semibold">Website</dt><dd className="mt-2 text-sm"><a href={e.website} rel="noopener noreferrer" className="underline">{e.website}</a></dd></div>}
            <div><dt className="font-semibold">Publications</dt><dd className="mt-2 text-sm text-muted">{e.publications.length ? e.publications.join("; ") : "To be added."}</dd></div>
          </dl>
          <h2 className="mt-12 text-3xl text-aubergine">Masterclasses</h2>
          <ul className="mt-4 grid gap-2">{masterclasses.length ? masterclasses.map((m) => <li key={m.id} className="rounded-2xl border border-line bg-white p-4">{m.title} <span className="text-sm text-muted">· {m.durationMin} min {m.isDraftPreview && "· in production"}</span></li>) : <li className="text-muted">None yet.</li>}</ul>
          <h2 className="mt-10 text-3xl text-aubergine">Lessons & contributions</h2>
          <ul className="mt-4 grid gap-1 text-sm">{lessons.filter((l) => l.format !== "masterclass").map((l) => <li key={l.id} className="border-b border-line/60 py-2">{l.title} <span className="text-muted">· {FORMAT_LABELS[l.format]}</span></li>)}</ul>
        </div>
      </div>
    </Container>
  );
}
