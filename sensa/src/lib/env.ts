import "server-only";

/**
 * Runtime configuration. Demo mode runs an embedded Postgres (PGlite) with
 * local demo accounts and sample content, and shows a visible banner.
 * Production mode requires a real Postgres/Supabase database and Supabase Auth.
 */
function bool(v: string | undefined): boolean {
  return v === "1" || v === "true";
}

const hasProductionDb = Boolean(process.env.DATABASE_URL);
const explicitDemo = bool(process.env.SENSA_DEMO_MODE);

export const env = {
  demoMode: explicitDemo || (!hasProductionDb && process.env.NODE_ENV !== "production"),
  databaseUrl: process.env.DATABASE_URL,
  // Serverless hosts (e.g. Vercel) only allow writing to /tmp; the demo database is then temporary.
  dataDir: process.env.SENSA_DATA_DIR ?? (process.env.VERCEL ? "/tmp/sensa-pglite" : ".data/pglite"),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  sessionSecret: process.env.SESSION_SECRET,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  stripeAllowLive: bool(process.env.STRIPE_ALLOW_LIVE_MODE),
  resendApiKey: process.env.RESEND_API_KEY,
  emailFrom: process.env.EMAIL_FROM ?? "SENSA <hello@example.com>",
  videoSigningKey: process.env.VIDEO_SIGNING_KEY,
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

/** Draft (unreviewed) content may be previewed only in demo mode, never in production. */
export const draftPreviewEnabled = env.demoMode;

export function stripeConfigured(): boolean {
  if (!env.stripeSecretKey) return false;
  if (env.stripeSecretKey.startsWith("sk_live_") && !env.stripeAllowLive) return false;
  return true;
}

export function supabaseAuthConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

export class ConfigurationError extends Error {}

export function assertProductionConfig(): void {
  if (env.demoMode) return;
  const missing: string[] = [];
  if (!env.databaseUrl) missing.push("DATABASE_URL");
  if (!env.supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!env.supabaseAnonKey) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (missing.length) {
    throw new ConfigurationError(
      `SENSA is not configured: missing ${missing.join(", ")}. Set SENSA_DEMO_MODE=true to run the local demo instead.`,
    );
  }
}
