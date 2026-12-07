"use client";
import { useActionState } from "react";
import { contactAction } from "@/app/actions/public";
import type { FormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/Button";
import { Field, FormMessage, Select, TextArea } from "@/components/ui/Field";

export function ContactForm({ defaultTopic = "general" }: { defaultTopic?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(contactAction, undefined);
  if (state?.success) return <FormMessage success={state.success} />;
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage error={state?.error} />
      <Field label="Your email" name="email" type="email" required autoComplete="email" defaultValue={state?.fields?.email} />
      <Select label="Topic" name="topic" defaultValue={defaultTopic}>
        <option value="general">General question</option><option value="membership">Membership & billing</option><option value="privacy">Privacy & data</option>
        <option value="accessibility">Accessibility</option><option value="professionals">Healthcare professionals</option><option value="press">Press & partnerships</option>
      </Select>
      <TextArea label="Message" name="message" required maxLength={5000} hint="Please don't include detailed health information. We cannot give individual medical advice." />
      <div className="sr-only" aria-hidden="true"><label>Leave empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <Button type="submit" disabled={pending} className="justify-self-start">Send message</Button>
    </form>
  );
}
