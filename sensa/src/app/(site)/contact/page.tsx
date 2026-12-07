import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";
import { ContactForm } from "@/components/site/ContactForm";

export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  return (
    <>
      <PageHero eyebrow="Contact" title="We would love to hear from you." intro="We usually reply within two working days. We cannot provide individual medical advice; if you need urgent help, contact your local emergency services." />
      <Container className="grid gap-12 py-16 lg:grid-cols-[1fr_20rem]">
        <div className="max-w-xl"><ContactForm /></div>
        <aside className="grid content-start gap-3 text-sm text-muted">
          <p><strong className="text-ink">Support:</strong> {brand.supportEmail}</p>
          <p><strong className="text-ink">Privacy requests:</strong> {brand.privacyEmail}</p>
          <p><strong className="text-ink">Professionals:</strong> {brand.professionalsEmail}</p>
        </aside>
      </Container>
    </>
  );
}
