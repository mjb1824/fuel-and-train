import type { Metadata } from "next";
import { listExperts } from "@/lib/services/admin";
import { draftPreviewEnabled } from "@/lib/env";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";
import { ExpertCard } from "@/components/site/ExpertCard";
import { DraftNotice } from "@/components/lesson/DraftNotice";

export const metadata: Metadata = { title: "Our experts", description: "The professionals who create and review SENSA content, with verified credentials and disclosures.", alternates: { canonical: "/experts" } };

export default async function ExpertsPage() {
  const experts = (await listExperts()).filter((e) => !e.isPlaceholder || draftPreviewEnabled);
  return (
    <>
      <PageHero eyebrow="Meet our experts" title="The people behind the lessons." intro="Every expert profile shows verified credentials, the content they have presented or reviewed, and any relevant financial relationships." />
      <Container className="py-16">
        {experts.some((e) => e.isPlaceholder) && <div className="mb-10"><DraftNotice kind="profile" /></div>}
        {experts.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{experts.map((e) => <li key={e.id}><ExpertCard expert={e} /></li>)}</ul>
        ) : <p className="text-muted">Our expert team is being assembled. Profiles will appear here once credentials are verified.</p>}
      </Container>
    </>
  );
}
