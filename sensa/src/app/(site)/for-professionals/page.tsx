import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";
import { ContactForm } from "@/components/site/ContactForm";

export const metadata: Metadata = { title: "For healthcare professionals", description: `How ${brand.name} can complement professional care with reviewed patient education.`, alternates: { canonical: "/for-professionals" } };

export default function ProfessionalsPage() {
  return (
    <>
      <PageHero eyebrow="For healthcare professionals" title="Education that supports the care you provide." intro={`${brand.name} offers patients structured, clinically reviewed education between appointments — never replacing your assessment or treatment.`} theme="sage" />
      <Container className="py-16">
        <ul className="grid gap-5 md:grid-cols-3">
          {[
            ["Gynaecologists & vulvar clinics", "Patient-friendly explanations of vulvar pain, assessment pathways and how to prepare for appointments."],
            ["Pelvic physiotherapists", "Education on pelvic floor function, relaxation, and what physiotherapy involves — with exercise content only as reviewed by physiotherapists."],
            ["Psychologists & sex therapists", "Pain science, fear and anticipation, communication and intimacy without pressure."],
          ].map(([t, d]) => <li key={t} className="rounded-[var(--radius-card)] border border-line bg-white p-6"><h2 className="text-2xl text-aubergine">{t}</h2><p className="mt-2 text-sm text-muted">{d}</p></li>)}
        </ul>
        <div className="mt-14 grid gap-10 lg:grid-cols-2">
          <section>
            <h2 className="text-4xl text-aubergine">Work with us</h2>
            <ul className="mt-5 grid gap-3 text-muted">
              <li><strong className="text-ink">Professional information pack</strong> — platform overview, editorial standards and content outlines. [Available on request.]</li>
              <li><strong className="text-ink">Expert collaboration</strong> — author or review lessons within your scope, with transparent credit and disclosure.</li>
              <li><strong className="text-ink">Referral information</strong> — patient leaflets explaining what SENSA is and is not.</li>
              <li><strong className="text-ink">Clinic-sponsored access</strong> — institutional licences are planned.</li>
            </ul>
            <p className="mt-5 text-sm text-muted">We do not pay referral commissions to healthcare professionals.</p>
          </section>
          <section className="rounded-[var(--radius-card)] bg-cream p-6"><h2 className="text-3xl text-aubergine">Get in touch</h2><div className="mt-5"><ContactForm defaultTopic="professionals" /></div></section>
        </div>
      </Container>
    </>
  );
}
