"use client";
import { useActionState } from "react";
import { updateProfileAction, updateInterestsAction, deleteAccountAction, invitePartnerAction, feedbackAction } from "@/app/actions/member";
import type { FormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, FormMessage, TextArea } from "@/components/ui/Field";
import { learningPrefOptions, timeOptions, goalOptions, experienceOptions } from "@/content/onboarding";

export function PreferencesForm({ displayName, learningPrefs, timePref, discreet, productEmail }: { displayName: string; learningPrefs: string[]; timePref: string | null; discreet: boolean; productEmail: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfileAction, undefined);
  return (
    <form action={action} className="grid gap-6">
      <FormMessage error={state?.error} success={state?.success} />
      <Field label="Display name" name="displayName" defaultValue={displayName} maxLength={60} />
      <fieldset>
        <legend className="text-sm font-medium">How you like to learn</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">{learningPrefOptions.map((o) => <Checkbox key={o.id} name="learningPrefs" value={o.id} label={o.label} defaultChecked={learningPrefs.includes(o.id)} />)}</div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium">Time available</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {timeOptions.map((o) => (
            <label key={o.id} className="flex items-center gap-3 text-sm"><input type="radio" name="timePref" value={o.id} defaultChecked={timePref === o.id} className="size-5 accent-aubergine" />{o.label}</label>
          ))}
        </div>
      </fieldset>
      <fieldset className="grid gap-3">
        <legend className="text-sm font-medium">Notifications</legend>
        <Checkbox name="discreet" label="Discreet notifications" description="Email subjects and previews never mention health topics. Recommended." defaultChecked={discreet} />
        <Checkbox name="productEmail" label="Occasional emails about new content" defaultChecked={productEmail} />
      </fieldset>
      <Button type="submit" disabled={pending} className="justify-self-start">Save preferences</Button>
    </form>
  );
}

export function InterestsForm({ goals, experience }: { goals: string[]; experience: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateInterestsAction, undefined);
  return (
    <form action={action} className="grid gap-6">
      <FormMessage error={state?.error} success={state?.success} />
      <fieldset><legend className="text-sm font-medium">Interests</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">{goalOptions.map((o) => <Checkbox key={o.id} name="goals" value={o.id} label={o.label} defaultChecked={goals.includes(o.id)} />)}</div>
      </fieldset>
      <fieldset><legend className="text-sm font-medium">Experience</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">{experienceOptions.map((o) => <Checkbox key={o.id} name="experience" value={o.id} label={o.label} defaultChecked={experience.includes(o.id)} />)}</div>
      </fieldset>
      <Button type="submit" disabled={pending} variant="secondary" className="justify-self-start">Update interests</Button>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccountAction, undefined);
  return (
    <form action={action} className="grid gap-4">
      <FormMessage error={state?.error} />
      <Field label='Type DELETE to confirm' name="confirm" required autoComplete="off" />
      <Button type="submit" variant="danger" disabled={pending} className="justify-self-start">Permanently delete my account</Button>
    </form>
  );
}

export function InvitePartnerForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(invitePartnerAction, undefined);
  return (
    <form action={action} className="grid gap-4">
      <FormMessage error={state?.error} success={state?.success} />
      <Field label="Your partner's email" name="email" type="email" required autoComplete="off" />
      <Checkbox name="shareName" label="Show my display name in the invitation" description="Off by default. Nothing else about you is ever shared." />
      <Button type="submit" disabled={pending} className="justify-self-start">Send invitation</Button>
    </form>
  );
}

export function FeedbackForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(feedbackAction, undefined);
  if (state?.success) return <FormMessage success={state.success} />;
  return (
    <form action={action} className="grid gap-4">
      {(["usefulness", "accessibility"] as const).map((k) => (
        <fieldset key={k}><legend className="text-sm font-medium capitalize">{k === "usefulness" ? "How useful is SENSA for you?" : "How accessible is SENSA for you?"}</legend>
          <div className="mt-2 flex gap-2">{[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-sm has-[:checked]:bg-aubergine has-[:checked]:text-white"><input type="radio" name={k} value={n} className="sr-only" />{n}<span className="sr-only"> of 5</span></label>
          ))}</div>
        </fieldset>
      ))}
      <TextArea label="Anything else?" name="comment" hint="Anonymous. Please don't include health details." maxLength={2000} />
      <Button type="submit" variant="secondary" disabled={pending} className="justify-self-start">Send feedback</Button>
    </form>
  );
}
