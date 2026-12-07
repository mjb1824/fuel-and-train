import type { Metadata } from "next";
import { homeFaq } from "@/content/faq";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";
import { Faq } from "@/components/site/Faq";

export const metadata: Metadata = { title: "Frequently asked questions", alternates: { canonical: "/faq" } };

const more = [
  { q: "Is SENSA suitable for partners?", a: "Yes. Premium members can invite a partner to the Partner Academy. Partners have their own separate account and never see any of the member's information." },
  { q: "Who creates the content?", a: "Qualified professionals — gynaecologists, pelvic health physiotherapists, psychologists, sex therapists and pain researchers. Every health lesson is clinically reviewed before publication." },
  { q: "Is the content explicit?", a: "No. Content is adult, educational and respectful. Anatomical illustrations are neutral and non-sexualised." },
  { q: "Who is SENSA for?", a: "Adults aged 18 and over. The initial focus is women experiencing vulvar pain, painful sex, pelvic floor tension or difficulties with pleasure, and anyone wanting reliable education." },
  { q: "Which languages are available?", a: "English at launch. Italian, Spanish, French, German, Portuguese and Hebrew are planned, with translated clinical content reviewed before release." },
];

export default function FaqPage() {
  const items = [...homeFaq, ...more];
  return (
    <>
      <PageHero eyebrow="Help" title="Frequently asked questions" />
      <Container className="py-16"><div className="max-w-3xl"><Faq items={items} /></div></Container>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) }).replace(/</g, "\\u003c") }} />
    </>
  );
}
