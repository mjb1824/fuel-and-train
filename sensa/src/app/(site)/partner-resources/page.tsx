import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Partner resources", description: "Education for partners of people experiencing pelvic or sexual pain.", alternates: { canonical: "/partner-resources" } };

export default function PartnerResourcesPage() {
  return (
    <>
      <PageHero eyebrow="Partners" title="For partners who want to understand." intro="Pelvic pain affects relationships. The Partner Academy helps partners listen, respect boundaries and explore intimacy without pressure." theme="sage" />
      <Container className="grid gap-8 py-16 lg:grid-cols-2">
        <section className="rounded-[var(--radius-card)] border border-line bg-white p-6">
          <h2 className="text-3xl text-aubergine">What the Partner Academy covers</h2>
          <ul className="mt-4 grid gap-2 text-muted">
            <li>Understanding vulvodynia and pelvic pain</li><li>How to listen and offer support</li><li>Respecting boundaries</li>
            <li>Why pain is not a lack of attraction</li><li>Communication without pressure</li><li>Exploring non-penetrative intimacy</li>
            <li>Supporting professional care</li><li>Navigating frustration constructively</li>
          </ul>
        </section>
        <section className="rounded-[var(--radius-card)] bg-aubergine p-6 text-cream on-dark">
          <h2 className="text-3xl text-white">How partner access works</h2>
          <p className="mt-3 text-cream/85">A Premium member invites their partner by email. The partner gets a separate account with Partner Academy access only. They never see the member’s answers, check-ins, history or progress — and the member can revoke access at any time.</p>
          <div className="mt-6"><ButtonLink href="/pricing" variant="light">Membership options</ButtonLink></div>
        </section>
      </Container>
    </>
  );
}
