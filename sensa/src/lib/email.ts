import "server-only";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { brand } from "@/config/brand";

/**
 * Transactional email. Sends via Resend when RESEND_API_KEY is set; otherwise the
 * message is written to the development outbox (/admin/emails) only.
 */
export async function sendEmail(to: string, templateKey: string, vars: Record<string, string> = {}): Promise<void> {
  const db = await getDb();
  const [tpl] = await db.query<{ subject: string; body: string }>("select subject, body from public.email_templates where key = $1", [templateKey]);
  if (!tpl) throw new Error(`Unknown email template ${templateKey}`);
  const all: Record<string, string> = { brand: brand.name, siteUrl: env.siteUrl, name: "", ...vars };
  const render = (s: string) => s.replace(/\{\{(\w+)\}\}/g, (_, k: string) => all[k] ?? "");
  const subject = render(tpl.subject);
  const body = render(tpl.body);

  let provider = "dev-outbox";
  let providerId: string | null = null;
  if (env.resendApiKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.resendApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.emailFrom, to, subject, text: body }),
    });
    if (!res.ok) throw new Error(`Email provider error ${res.status}`);
    provider = "resend";
    providerId = ((await res.json()) as { id?: string }).id ?? null;
  }
  await db.query(
    "insert into public.email_outbox (to_email, template_key, subject, body, provider, provider_id) values ($1, $2, $3, $4, $5, $6)",
    [to, templateKey, subject, provider === "dev-outbox" ? body : "[sent via provider]", provider, providerId],
  );
}
