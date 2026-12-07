import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";

export const metadata: Metadata = { title: "Research & scientific approach", description: "How SENSA content is written, reviewed, referenced and kept up to date.", alternates: { canonical: "/research" } };

const workflow = [
  ["Draft", "A qualified author writes the lesson outline and script, with references."],
  ["Expert review", "A clinical reviewer, working within their professional scope, checks accuracy, safety, tone and references."],
  ["Revision", "The author addresses every comment. Any change creates a new version that must be reviewed again."],
  ["Approved", "Only the exact reviewed version can be approved."],
  ["Published", "Members see the author, reviewer, credentials, review date and version on every lesson."],
  ["Periodic review", "Each lesson is scheduled for re-review, at least every 12 months, and sooner if evidence changes or a concern is reported."],
];

export default function ResearchPage() {
  return (
    <>
      <PageHero eyebrow="Scientific approach" title="Evidence-informed, carefully reviewed." intro="Health information deserves care. Here is how we make sure what you read is accurate, safe and honest about uncertainty." theme="sage" />
      <Container className="py-16">
        <h2 className="text-4xl text-aubergine">Our content workflow</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {workflow.map(([t, d], i) => (
            <li key={t} className="rounded-[var(--radius-card)] border border-line bg-white p-6"><p className="text-sm font-semibold text-plum">Step {i + 1}</p><h3 className="mt-1 text-2xl text-aubergine">{t}</h3><p className="mt-2 text-sm text-muted">{d}</p></li>
          ))}
        </ol>
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          <section className="rounded-[var(--radius-card)] bg-cream p-6">
            <h2 className="text-3xl text-aubergine">What we will not do</h2>
            <ul className="mt-3 grid gap-2 text-muted">
              <li>Publish health content that has not been clinically reviewed.</li>
              <li>Invent statistics, success rates, references or testimonials.</li>
              <li>Prescribe exercise frequencies, intensities or dilator progressions.</li>
              <li>Suggest that pain is imaginary or purely psychological.</li>
              <li>Publish unreviewed AI-generated or machine-translated clinical content.</li>
            </ul>
          </section>
          <section className="rounded-[var(--radius-card)] bg-lavender-soft/60 p-6">
            <h2 className="text-3xl text-aubergine">Report a concern</h2>
            <p className="mt-3 text-muted">Every lesson has a “Report a concern” option. Reports about inaccurate, outdated or unsafe content go directly to our editorial and clinical team for review.</p>
          </section>
        </div>
      </Container>
    </>
  );
}
