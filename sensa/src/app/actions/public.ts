"use server";
import { contactSchema, firstError } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { submitSupportRequest } from "@/lib/services/admin";
import { getSession } from "@/lib/auth/session";
import type { FormState } from "./auth";

export async function contactAction(_: FormState, form: FormData): Promise<FormState> {
  if (form.get("website")) return { success: "Thank you." }; // honeypot
  if (!(await rateLimit("contact", 5))) return { error: "Too many messages. Please try again later." };
  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error), fields: { email: String(form.get("email") ?? "") } };
  const s = await getSession();
  await submitSupportRequest(s?.userId ?? null, parsed.data.email, parsed.data.topic, parsed.data.message);
  return { success: "Thank you — we have received your message and will reply by email." };
}
