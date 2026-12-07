import Link from "next/link";
import { brand } from "@/config/brand";
import { draftPreviewEnabled } from "@/lib/env";
import { entryCards } from "@/content/hubs";
import { homeFaq } from "@/content/faq";
import { premiumFeatures } from "@/config/pricing";
import { listLessons } from "@/lib/services/content";
import { listExperts, isEnabled } from "@/lib/services/admin";
import { hasVerifiedExperts } from "@/lib/services/site";
import { listPlans, priceLabel } from "@/lib/services/billing";
import { ButtonLink } from "@/components/ui/Button";
import { Container, SectionHeading } from "@/components/ui/Card";
import { OrganicArt } from "@/components/ui/Art";
import { Badge } from "@/components/ui/Badge";
import { LessonCard } from "@/components/lesson/LessonCard";
import { ExpertCard } from "@/components/site/ExpertCard";
import { Faq } from "@/components/site/Faq";
import { FORMAT_LABELS } from "@/lib/types";

const libraryPicks: [string, string][] = [
  ["pelvic-floor", "Pelvic floor education"],
  ["mind-pain", "Pain science"],
  ["breathe-relax", "Guided relaxation"],
  ["move", "Movement"],
  ["sensation", "Body awareness"],
  ["dilator-education", "Dilator education"],
  ["intimacy", "Intimacy"],
  ["pleasure", "Pleasure"],
  ["partner-academy", "Partner education"],
];

export default async function HomePage() {
  const [lessons, experts, verified, plans, storiesEnabled] = await Promise.all([
    listLessons(),
    listExperts(),
    hasVerifiedExperts(),
    listPlans(),
    isEnabled("personal_stories"),
  ]);
  const shownExperts = experts.filter((e) => !e.isPlaceholder || draftPreviewEnabled).slice(0, 6);
  const picks = libraryPicks
    .map(([c, label]) => ({ label, lesson: lessons.find((l) => l.collectionId === c && l.format !== "masterclass") }))
    .filter((p) => p.lesson);
  const annual = plans.find((p) => p.interval === "year" && !p.founding);

  return (
    <>
      {/* 1 — Hero */}
      <section className="relative overflow-hidden">
        <div className="grain absolute inset-0 opacity-60" aria-hidden="true" />
        <Container className="relative grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="animate-fade-up">
            <p className="eyebrow">Pelvic & intimate wellbeing</p>
            <h1 className="mt-4 text-5xl text-aubergine sm:text-7xl">A better relationship with your body starts here.</h1>
            <p className="mt-6 max-w-xl text-lg text-muted sm:text-xl">
              {verified
                ? "Expert-led education and guided experiences to help you understand pelvic pain, explore your body and reconnect with comfort, confidence and pleasure."
                : "Thoughtful education and guided experiences to help you understand pelvic pain, explore your body and reconnect with comfort, confidence and pleasure."}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/register">Discover your journey</ButtonLink>
              <ButtonLink href="/how-it-works" variant="secondary">Explore {brand.name}</ButtonLink>
            </div>
            <p className="mt-6 text-sm font-medium text-plum">
              {verified ? "Expert-led. Evidence-informed. At your own pace." : "Private by design. Shame-free. At your own pace."}
            </p>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-md">
            <div className="absolute inset-0 overflow-hidden rounded-[42%_58%_55%_45%/48%_42%_58%_52%] shadow-[var(--shadow-soft)] animate-float">
              <OrganicArt theme="lavender" seed={7} variant="blobs" />
            </div>
            <div className="absolute -bottom-4 -left-4 w-56 rounded-3xl border border-line bg-white/95 p-4 text-sm shadow-[var(--shadow-soft)]">
              <p className="font-display text-xl text-aubergine">Today, gently</p>
              <p className="mt-1 text-muted">A five-minute grounding session. Nothing to achieve.</p>
            </div>
          </div>
        </Container>
      </section>

      {/* 2 — What brings you here? */}
      <section aria-labelledby="brings-you" className="py-16">
        <Container>
          <SectionHeading eyebrow="Start where you are" title={<span id="brings-you">What brings you here?</span>} intro="Choose anything that resonates. Your choice simply opens an educational overview — we do not record it." />
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {entryCards.map((c, i) => (
              <li key={c.label}>
                <Link href={c.href} className="group flex h-full min-h-28 flex-col justify-between rounded-3xl border border-line bg-white p-5 transition hover:border-plum hover:bg-lavender-soft/40">
                  <span className="font-display text-xl leading-snug text-aubergine">{c.label}</span>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-plum">
                    Learn more <span aria-hidden="true" className="transition group-hover:translate-x-1">→</span>
                  </span>
                  <span className="sr-only">({i + 1} of {entryCards.length})</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted">
            Not sure what is causing your symptoms? That is common. <Link href="/learn" className="font-medium text-plum underline underline-offset-2">Browse all education hubs</Link> or speak with a healthcare professional.
          </p>
        </Container>
      </section>

      {/* 3 — How SENSA works */}
      <section aria-labelledby="how" className="bg-cream py-20">
        <Container>
          <SectionHeading eyebrow="How it works" title={<span id="how">Your body, at your pace.</span>} />
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              ["Discover", "Discover educational content that matches your interests — with no diagnosis needed."],
              ["Build", "Build a routine at your own pace. Pause, repeat or skip anything. No streaks, no pressure."],
              ["Explore", "Learn, reflect and explore new resources, and bring better questions to your professionals."],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-[var(--radius-card)] bg-ivory p-8">
                <span className="font-display text-5xl text-plum" aria-hidden="true">0{i + 1}</span>
                <h3 className="mt-4 text-3xl text-aubergine"><span className="sr-only">Step {i + 1}: </span>{t}</h3>
                <p className="mt-3 text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* 4 — Library */}
      <section aria-labelledby="library" className="py-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading eyebrow="The library" title={<span id="library">Explore the library</span>} intro="Short videos, guided audio and expert masterclasses across twelve collections." />
            <ButtonLink href="/programs" variant="secondary">See all programmes</ButtonLink>
          </div>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {picks.map(({ label, lesson }) => (
              <li key={label}>
                <p className="mb-2 text-sm font-semibold text-plum">{label}</p>
                <LessonCard lesson={lesson!} href="/programs" />
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted">
            Formats include {Object.values(FORMAT_LABELS).slice(0, 6).join(", ").toLowerCase()} and more. Items marked as having safety prerequisites open only after related education.
          </p>
        </Container>
      </section>

      {/* 5 — Experts */}
      <section aria-labelledby="experts" className="bg-lavender-soft/50 py-20">
        <Container>
          <SectionHeading eyebrow="The team" title={<span id="experts">Meet the experts</span>} intro="Gynaecologists, pelvic health physiotherapists, clinical psychologists, certified sex therapists and pain researchers." />
          {shownExperts.length > 0 ? (
            <>
              {shownExperts.some((e) => e.isPlaceholder) && (
                <p className="mt-6 max-w-2xl text-sm text-muted">These are placeholder profiles that show the layout. Real experts, their verified credentials and their disclosures will appear here once contracted.</p>
              )}
              <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {shownExperts.map((e) => <li key={e.id}><ExpertCard expert={e} /></li>)}
              </ul>
            </>
          ) : (
            <p className="mt-8 max-w-xl text-muted">We are assembling our expert team. Profiles, verified credentials and disclosures will be published here.</p>
          )}
        </Container>
      </section>

      {/* 6 — Personal stories: unpublished until genuine, consented stories exist */}
      {storiesEnabled ? null : draftPreviewEnabled ? (
        <section aria-labelledby="stories" className="py-16">
          <Container>
            <div className="rounded-[var(--radius-card)] border border-dashed border-plum/40 p-8">
              <Badge tone="warn">Unpublished section</Badge>
              <h2 id="stories" className="mt-3 text-3xl text-aubergine">Personal stories</h2>
              <p className="mt-2 max-w-2xl text-muted">This space is reserved for real experiences shared voluntarily, with consent, and reviewed for safety. It stays hidden on the live site until genuine stories are available. We never publish invented testimonials.</p>
            </div>
          </Container>
        </section>
      ) : null}

      {/* 7 — Membership */}
      <section aria-labelledby="membership" className="py-20">
        <Container className="grid gap-10 rounded-[2rem] bg-aubergine px-6 py-14 text-cream sm:px-12 lg:grid-cols-2 on-dark">
          <div>
            <p className="eyebrow !text-lavender">Membership</p>
            <h2 id="membership" className="mt-2 text-4xl text-white sm:text-5xl">Everything in one private space.</h2>
            <p className="mt-4 text-cream/85">Start free. Upgrade when it feels right — and cancel whenever you like.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/pricing" variant="light">{annual ? `Premium from ${priceLabel(annual)}` : "See membership"}</ButtonLink>
              <ButtonLink href="/register" variant="ghost" className="!text-cream hover:!bg-white/10">Create a free account</ButtonLink>
            </div>
          </div>
          <ul className="grid gap-3 text-cream/90">
            {[...premiumFeatures.slice(0, 2), "Short educational videos and guided audio", "Expert masterclasses and an exercise library (as clinically approved)", "Optional progress tools", "Partner education", "Newly published content"].map((f) => (
              <li key={f} className="flex gap-3"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-terracotta" />{f}</li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 8 — FAQ and final CTA */}
      <section aria-labelledby="faq" className="py-16">
        <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionHeading eyebrow="Questions" title={<span id="faq">Frequently asked</span>} intro={<>More answers on our <Link href="/faq" className="text-plum underline underline-offset-2">FAQ page</Link>.</>} />
          <Faq items={homeFaq} />
        </Container>
      </section>
      <section className="pb-8">
        <Container className="text-center">
          <h2 className="mx-auto max-w-2xl text-4xl text-aubergine sm:text-5xl">{brand.tagline}</h2>
          <div className="mt-8 flex justify-center gap-3">
            <ButtonLink href="/register">Discover your journey</ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
