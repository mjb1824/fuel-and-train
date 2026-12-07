import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "About", description: `Why ${brand.name} exists and the principles behind it.`, alternates: { canonical: "/about" } };

const principles = [
  ["Trust", "Health content is published only after review by qualified professionals, with authors, reviewers and dates shown on every lesson."],
  ["Understanding", "Clear, shame-free explanations. Pain is real; it is never 'just in your head', and it is never something you must push through."],
  ["Autonomy", "No streaks, no penalties, no mandatory goals. Penetration and orgasm are never presented as targets."],
  ["Privacy", "Private by default. No advertising pixels. Optional health information is stored separately, with its own consent."],
  ["Accessibility", "Captions, transcripts, keyboard navigation and reduced-motion support, built in from the start."],
  ["Responsibility", `${brand.name} is education, not diagnosis or treatment. We encourage professional care and help you prepare for it.`],
];

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow={`About ${brand.name}`} title="An intelligent, private space for intimate wellbeing." intro={`${brand.name} exists because too many women wait years to have pelvic and sexual pain understood. We are building a calm, beautiful place to learn about your body — starting with vulvar and pelvic pain, and growing to cover postpartum health, menopause, endometriosis-related intimacy and more.`} />
      <Container className="py-16">
        <h2 className="text-4xl text-aubergine">What guides us</h2>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {principles.map(([t, d]) => (
            <li key={t} className="rounded-[var(--radius-card)] border border-line bg-white p-6"><h3 className="text-2xl text-aubergine">{t}</h3><p className="mt-2 text-muted">{d}</p></li>
          ))}
        </ul>
        <div className="mt-16 rounded-[var(--radius-card)] bg-cream p-8">
          <h2 className="text-3xl text-aubergine">Where we are today</h2>
          <p className="mt-3 max-w-3xl text-muted">{brand.name} is in development. Our expert team is being assembled and lesson content is being written and clinically reviewed. Until then, health lessons are not published. We would rather launch carefully than quickly.</p>
          <div className="mt-6 flex gap-3"><ButtonLink href="/research">Our scientific approach</ButtonLink><ButtonLink href="/contact" variant="secondary">Get in touch</ButtonLink></div>
        </div>
      </Container>
    </>
  );
}
