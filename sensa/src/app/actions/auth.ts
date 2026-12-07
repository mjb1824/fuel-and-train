"use server";
import { redirect } from "next/navigation";
import { registerSchema, signInSchema, firstError } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { register, signIn, signOut, AuthError } from "@/lib/services/accounts";
import { acceptInvitation } from "@/lib/services/partners";

export type FormState = { error?: string; success?: string; fields?: Record<string, string> } | undefined;

function safeNext(v: FormDataEntryValue | null): string {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "";
}

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  if (!(await rateLimit("register", 8))) return { error: "Too many attempts. Please wait a few minutes and try again." };
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  const fields = { email: String(form.get("email") ?? ""), displayName: String(form.get("displayName") ?? "") };
  if (!parsed.success) return { error: firstError(parsed.error), fields };
  const invite = String(form.get("invite") ?? "");
  let needsConfirmation = false;
  let userId: string | null = null;
  try {
    const res = await register({ email: parsed.data.email, password: parsed.data.password, displayName: parsed.data.displayName || undefined, productEmail: Boolean(parsed.data.productEmail) });
    needsConfirmation = res.needsConfirmation;
    userId = res.userId;
    if (invite && userId) await acceptInvitation(invite, userId);
  } catch (e) {
    return { error: e instanceof AuthError || e instanceof Error ? e.message : "Something went wrong.", fields };
  }
  if (needsConfirmation) return { success: "Check your inbox to confirm your email address, then sign in." };
  redirect(invite ? "/partner" : "/onboarding");
}

export async function signInAction(_: FormState, form: FormData): Promise<FormState> {
  if (!(await rateLimit("signin", 10))) return { error: "Too many attempts. Please wait a few minutes and try again." };
  const parsed = signInSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error), fields: { email: String(form.get("email") ?? "") } };
  try {
    await signIn(parsed.data.email, parsed.data.password);
  } catch (e) {
    return { error: e instanceof AuthError ? e.message : "Sign-in failed. Please try again.", fields: { email: parsed.data.email } };
  }
  redirect(safeNext(form.get("next")) || "/app");
}

export async function signOutAction(form: FormData): Promise<void> {
  await signOut(form.get("everywhere") === "1");
  redirect("/");
}
