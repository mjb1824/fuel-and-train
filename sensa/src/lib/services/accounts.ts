import "server-only";
import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createDemoSession, destroyDemoSession } from "@/lib/auth/session";
import { recordConsent } from "@/lib/services/member";
import { sendEmail } from "@/lib/email";
import { track } from "@/lib/analytics";

export class AuthError extends Error {}

/**
 * Registration and sign-in. Production uses Supabase Auth (email confirmation,
 * password reset, optional MFA are configured in the Supabase project).
 * Demo mode uses local scrypt-hashed credentials — for local development only.
 */
export async function register(input: { email: string; password: string; displayName?: string; productEmail: boolean }): Promise<{ userId: string | null; needsConfirmation: boolean }> {
  let userId: string;
  let needsConfirmation = false;
  if (env.demoMode) {
    const db = await getDb();
    const [exists] = await db.query("select 1 from auth.users where email = $1", [input.email]);
    if (exists) throw new AuthError("An account with this email may already exist. Try signing in instead.");
    userId = randomUUID();
    const hash = await hashPassword(input.password);
    await db.tx(async (q) => {
      await q.query("insert into auth.users (id, email) values ($1, $2)", [userId, input.email]);
      await q.query("insert into demo_auth.credentials (user_id, password_hash) values ($1, $2)", [userId, hash]);
    });
  } else {
    const { getSupabaseServerClient } = await import("@/lib/auth/supabase");
    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({ email: input.email, password: input.password, options: { emailRedirectTo: `${env.siteUrl}/app` } });
    if (error || !data.user) throw new AuthError(error?.message ?? "We could not create your account.");
    userId = data.user.id;
    needsConfirmation = !data.session;
  }

  const db = await getDb();
  await db.query("update public.profiles set display_name = $2, age_confirmed_at = now() where id = $1", [userId, input.displayName?.trim() || null]);
  await recordConsent(userId, "terms", true);
  await recordConsent(userId, "privacy", true);
  await recordConsent(userId, "adult_confirmation", true);
  await recordConsent(userId, "product_email", input.productEmail);
  await track("registration");
  await sendEmail(input.email, "welcome", { name: input.displayName ? ` ${input.displayName.trim()}` : "" }).catch(() => undefined);

  if (env.demoMode) await createDemoSession(userId);
  return { userId, needsConfirmation };
}

export async function signIn(email: string, password: string): Promise<string> {
  const generic = new AuthError("That email and password combination did not work.");
  if (env.demoMode) {
    const db = await getDb();
    const [row] = await db.query<{ id: string; password_hash: string; deleted_at: Date | null }>(
      `select u.id, c.password_hash, p.deleted_at from auth.users u join demo_auth.credentials c on c.user_id = u.id
       join public.profiles p on p.id = u.id where u.email = $1`,
      [email],
    );
    // Always run a hash comparison to avoid revealing which emails exist through timing.
    const ok = await verifyPassword(password, row?.password_hash ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$" + "A".repeat(86) + "==");
    if (!row || !ok || row.deleted_at) throw generic;
    await createDemoSession(row.id);
    return row.id;
  }
  const { getSupabaseServerClient } = await import("@/lib/auth/supabase");
  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) throw generic;
  return data.user.id;
}

export async function signOut(everywhere = false): Promise<void> {
  if (env.demoMode) return destroyDemoSession(everywhere);
  const { getSupabaseServerClient } = await import("@/lib/auth/supabase");
  const supabase = await getSupabaseServerClient();
  await supabase.auth.signOut({ scope: everywhere ? "global" : "local" });
}
