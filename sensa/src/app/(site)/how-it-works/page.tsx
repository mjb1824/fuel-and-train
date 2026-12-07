import type { Metadata } from "next";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "How it works", description: "Create a private space, choose what interests you, and learn at your own pace.", alternates: { canonical: "/how-it-works" } };

const steps = [
  ["Create a free, private account", "Just an email and password. Adults 18+. No diagnosis needed, and no health questions are required."],
  ["Tell us what interests you — or skip it", "A 3-minute, optional setup. You choose whether to save your answers; if you don't, we use them once and forget them."],
  ["Get a gentle starting point", "Suggestions are based only on what you chose. We never infer a diagnosis or prescribe exercises."],
  ["Learn at your own pace", "Short videos, guided audio, articles and masterclasses. The 12-week journey is open from the start — pause, repeat or skip anything."],
  ["Build routines that fit your life", "Save lessons into routines by time and format. There are no streaks, and nothing is ever overdue."],
  ["Bring better questions to your professionals", "SENSA helps you prepare for appointments; it never replaces them."],
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero eyebrow="How it works" title="Your body, at your pace." intro="SENSA is designed around comfort and choice. Here is what to expect." theme="sage" />
      <Container className="py-16">
        <ol className="grid gap-5 md:grid-cols-2">
          {steps.map(([t, d], i) => (
            <li key={t} className="flex gap-5 rounded-[var(--radius-card)] border border-line bg-white p-6">
              <span className="font-display text-5xl text-lavender" aria-hidden="true">{i + 1}</span>
              <div><h2 className="text-2xl text-aubergine">{t}</h2><p className="mt-2 text-muted">{d}</p></div>
            </li>
          ))}
        </ol>
        <div className="mt-12 flex flex-wrap gap-3"><ButtonLink href="/register">Discover your journey</ButtonLink><ButtonLink href="/pricing" variant="secondary">Membership options</ButtonLink></div>
      </Container>
    </>
  );
}
