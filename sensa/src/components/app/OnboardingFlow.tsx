"use client";
import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { completeOnboarding, skipOnboarding, type OnboardingResult } from "@/app/actions/member";
import { goalOptions, experienceOptions, learningPrefOptions, timeOptions } from "@/content/onboarding";
import { Button, ButtonLink } from "@/components/ui/Button";
import { FORMAT_LABELS, type ContentFormat } from "@/lib/types";

const STEPS = ["Welcome", "Your interests", "Your experience", "How you like to learn", "Your time", "Your space"];

function ChoiceGroup({ name, legend, hint, options, type = "checkbox" }: { name: string; legend: string; hint: string; options: readonly { id: string; label: string }[]; type?: "checkbox" | "radio" }) {
  return (
    <fieldset>
      <legend tabIndex={-1} className="font-display text-4xl text-aubergine">{legend}</legend>
      <p className="mt-2 text-muted">{hint}</p>
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label key={o.id} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 has-[:checked]:border-aubergine has-[:checked]:bg-lavender-soft/60">
            <input type={type} name={name} value={o.id} className="size-5 accent-aubergine" />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function OnboardingFlow({ name }: { name: string | null }) {
  const [step, setStep] = useState(0);
  const [state, action, pending] = useActionState<OnboardingResult, FormData>(completeOnboarding, undefined);
  const headingRef = useRef<HTMLDivElement>(null);
  const go = (n: number) => {
    setStep(n);
    requestAnimationFrame(() => headingRef.current?.querySelector<HTMLElement>("legend, h1")?.focus());
  };

  if (state && "suggestions" in state) {
    return (
      <section aria-labelledby="space-title" className="animate-fade-up">
        <p className="eyebrow">Step 6 of 6 · Your personal learning space</p>
        <h1 id="space-title" className="mt-2 text-5xl text-aubergine">Here is a gentle place to begin</h1>
        <p className="mt-3 max-w-2xl text-muted">
          These suggestions are based only on the interests you chose. They are educational, not a diagnosis or a treatment plan.
          {state.saved ? " Your interests are saved privately — change or delete them any time in Privacy settings." : " Your answers were not saved."}
        </p>
        <ul className="mt-8 grid gap-3">
          {state.suggestions.map((s) => (
            <li key={s.slug}>
              <Link href={`/app/lesson/${s.slug}`} className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5 hover:border-plum">
                <span><span className="block font-display text-2xl text-aubergine">{s.title}</span><span className="text-sm text-muted">{FORMAT_LABELS[s.format as ContentFormat]} · {s.durationMin} min</span></span>
                <span aria-hidden="true" className="text-plum">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 rounded-2xl bg-cream p-4 text-sm text-muted">
          If your symptoms are new, changing, severe, or have not been assessed, please speak with a qualified healthcare professional. SENSA does not recommend internal exercises or clinical procedures based on a questionnaire.
        </p>
        <div className="mt-8"><ButtonLink href="/app">Go to my space</ButtonLink></div>
      </section>
    );
  }

  return (
    <div ref={headingRef}>
      <div className="mb-8">
        <p className="text-sm text-muted" aria-live="polite">Step {step + 1} of 6 · {STEPS[step]}</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream" aria-hidden="true">
          <div className="h-full rounded-full bg-plum transition-all" style={{ width: `${((step + 1) / 6) * 100}%` }} />
        </div>
      </div>
      <form action={action}>
        {state && "error" in state && <p role="alert" className="mb-4 text-danger">{state.error}</p>}
        <div hidden={step !== 0}>
          <h1 tabIndex={-1} className="text-5xl text-aubergine">Welcome{name ? `, ${name}` : ""}.</h1>
          <div className="mt-4 grid gap-4 text-lg text-muted">
            <p>SENSA offers education, guided audio and reflection about pelvic health, intimacy and pleasure — at your own pace.</p>
            <p>A few optional questions help us suggest where to start. Every question can be skipped. Suggestions come only from what you choose; we never guess a diagnosis.</p>
            <p>Takes about 3 minutes.</p>
          </div>
        </div>
        <div hidden={step !== 1}>
          <ChoiceGroup name="goals" legend="What would you like to explore?" hint="Choose any that apply, or none." options={goalOptions} />
        </div>
        <div hidden={step !== 2}>
          <ChoiceGroup name="experience" legend="Any previous experience?" hint="Entirely optional. This only helps us avoid repeating what you know." options={experienceOptions} />
          <label className="mt-8 flex items-start gap-3 rounded-2xl bg-lavender-soft/60 p-4 text-sm">
            <input type="checkbox" name="healthConsent" className="mt-1 size-5 accent-aubergine" />
            <span>
              <strong className="font-semibold">Save my interests and experience privately</strong> so my suggestions stay personal.
              <span className="block text-muted">This is optional health-related information. It is stored separately, never used for advertising, never shown to a partner, and you can delete it at any time. If you leave this unticked, we use your answers once to make suggestions and do not save them.</span>
            </span>
          </label>
        </div>
        <div hidden={step !== 3}>
          <ChoiceGroup name="learningPrefs" legend="How do you like to learn?" hint="Choose any that apply." options={learningPrefOptions} />
        </div>
        <div hidden={step !== 4}>
          <ChoiceGroup name="timePref" type="radio" legend="How much time feels right?" hint="A gentle guide only — there are no streaks and nothing is ever overdue." options={timeOptions} />
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          {step > 0 && <Button type="button" variant="secondary" onClick={() => go(step - 1)}>Back</Button>}
          {step < 4 && <Button type="button" onClick={() => go(step + 1)}>{step === 0 ? "Begin" : "Continue"}</Button>}
          {step === 4 && <Button type="submit" disabled={pending}>{pending ? "Preparing…" : "See my suggestions"}</Button>}
          {step > 0 && step < 4 && <Button type="button" variant="ghost" onClick={() => go(step + 1)}>Skip this question</Button>}
        </div>
      </form>
      <form action={skipOnboarding} className="mt-6">
        <button type="submit" className="text-sm text-muted underline underline-offset-2">Skip setup and go straight to my space</button>
      </form>
    </div>
  );
}
