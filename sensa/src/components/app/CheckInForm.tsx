"use client";
import { useActionState } from "react";
import { checkInAction } from "@/app/actions/member";
import type { FormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/Button";
import { FormMessage, TextArea } from "@/components/ui/Field";

const QUESTIONS = [
  ["wellbeing", "General wellbeing", "Low", "Good"],
  ["comfort", "Comfort", "Low", "High"],
  ["confidence", "Confidence", "Low", "High"],
  ["stress", "Stress", "Low", "High"],
  ["familiarity", "Familiarity with what I have been learning", "New to me", "Very familiar"],
] as const;

export function CheckInForm({ hasConsent }: { hasConsent: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(checkInAction, undefined);
  return (
    <form action={action} className="grid gap-6">
      <FormMessage error={state?.error} success={state?.success} />
      {QUESTIONS.map(([name, label, lo, hi]) => (
        <fieldset key={name}>
          <legend className="text-sm font-medium">{label} <span className="font-normal text-muted">(optional)</span></legend>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="w-20 text-xs text-muted">{lo}</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-sm has-[:checked]:border-aubergine has-[:checked]:bg-aubergine has-[:checked]:text-white">
                <input type="radio" name={name} value={n} className="sr-only" /><span>{n}<span className="sr-only"> of 5</span></span>
              </label>
            ))}
            <span className="text-xs text-muted">{hi}</span>
          </div>
        </fieldset>
      ))}
      <TextArea label="A private note" name="note" maxLength={2000} hint="Only you can see this." />
      {!hasConsent && (
        <label className="flex items-start gap-3 rounded-2xl bg-lavender-soft/60 p-4 text-sm">
          <input type="checkbox" name="consent" required className="mt-1 size-5 accent-aubergine" />
          <span>I agree to SENSA storing my check-ins as private, optional health-related information. They are never shared, never used for advertising, and I can delete them at any time.</span>
        </label>
      )}
      <Button type="submit" disabled={pending} className="justify-self-start">Save check-in</Button>
    </form>
  );
}
