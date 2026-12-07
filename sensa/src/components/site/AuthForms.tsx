"use client";
import Link from "next/link";
import { useActionState } from "react";
import { registerAction, signInAction, type FormState } from "@/app/actions/auth";
import { Field, Checkbox, FormMessage } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function SignInForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signInAction, undefined);
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage error={state?.error} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      <Button type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
      <p className="text-sm text-muted">New here? <Link href="/register" className="font-medium text-plum underline">Create a free account</Link></p>
    </form>
  );
}

export function RegisterForm({ invite }: { invite?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(registerAction, undefined);
  if (state?.success) return <FormMessage success={state.success} />;
  return (
    <form action={action} className="grid gap-5" noValidate>
      <FormMessage error={state?.error} />
      {invite && <input type="hidden" name="invite" value={invite} />}
      <Field label="What should we call you?" name="displayName" autoComplete="nickname" hint="A first name or nickname. You can leave this blank." defaultValue={state?.fields?.displayName} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} />
      <Field label="Password" name="password" type="password" autoComplete="new-password" required hint="At least 10 characters." minLength={10} />
      <fieldset className="grid gap-3">
        <legend className="sr-only">Confirmations</legend>
        <Checkbox name="adult" label="I am 18 or over." required />
        <Checkbox name="terms" required label={<>I accept the <Link href="/legal/terms" className="underline">terms</Link> and have read the <Link href="/legal/privacy" className="underline">privacy policy</Link> and <Link href="/legal/medical-disclaimer" className="underline">medical disclaimer</Link>.</>} />
        <Checkbox name="productEmail" label="Send me occasional, discreet emails about new content." description="Optional. You can change this at any time." />
      </fieldset>
      <Button type="submit" disabled={pending}>{pending ? "Creating your account…" : "Create account"}</Button>
      <p className="text-sm text-muted">Already have an account? <Link href="/signin" className="font-medium text-plum underline">Sign in</Link></p>
    </form>
  );
}
