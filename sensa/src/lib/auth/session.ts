import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { getDb } from "@/lib/db";
import type { AppRole, Session } from "@/lib/types";

/**
 * Sessions.
 * - Production: Supabase Auth (cookie handling via @supabase/ssr).
 * - Demo mode: a random session id stored server-side in demo_auth.sessions and
 *   sent as an HMAC-signed, httpOnly cookie. Demo auth is for local development only.
 */
export const SESSION_COOKIE = "sensa_session";
const SESSION_DAYS = 14;

function secret(): string {
  const s = env.sessionSecret;
  if (s && s.length >= 32) return s;
  if (env.demoMode) return "sensa-demo-only-session-secret-change-me-please";
  throw new Error("SESSION_SECRET (32+ characters) is required");
}

function sign(value: string): string {
  return `${value}.${createHmac("sha256", secret()).update(value).digest("base64url")}`;
}

function unsign(signed: string | undefined): string | null {
  if (!signed) return null;
  const i = signed.lastIndexOf(".");
  if (i < 1) return null;
  const value = signed.slice(0, i);
  const expected = Buffer.from(sign(value));
  const given = Buffer.from(signed);
  return expected.length === given.length && timingSafeEqual(expected, given) ? value : null;
}

async function ensureSessionTable() {
  const db = await getDb();
  await db.query(`create table if not exists demo_auth.sessions (
    id text primary key, user_id uuid not null references auth.users(id) on delete cascade,
    created_at timestamptz not null default now(), expires_at timestamptz not null)`);
  return db;
}

export async function createDemoSession(userId: string): Promise<void> {
  const db = await ensureSessionTable();
  const id = randomBytes(32).toString("base64url");
  await db.query("insert into demo_auth.sessions (id, user_id, expires_at) values ($1, $2, now() + ($3 || ' days')::interval)", [id, userId, String(SESSION_DAYS)]);
  (await cookies()).set(SESSION_COOKIE, sign(id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && env.siteUrl.startsWith("https"),
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function destroyDemoSession(everywhere = false): Promise<void> {
  const store = await cookies();
  const id = unsign(store.get(SESSION_COOKIE)?.value);
  if (id) {
    const db = await ensureSessionTable();
    if (everywhere) {
      await db.query("delete from demo_auth.sessions where user_id = (select user_id from demo_auth.sessions where id = $1)", [id]);
    } else {
      await db.query("delete from demo_auth.sessions where id = $1", [id]);
    }
  }
  store.delete(SESSION_COOKIE);
}

async function currentUserId(): Promise<string | null> {
  if (env.demoMode) {
    const id = unsign((await cookies()).get(SESSION_COOKIE)?.value);
    if (!id) return null;
    const db = await ensureSessionTable();
    const rows = await db.query<{ user_id: string }>("select user_id from demo_auth.sessions where id = $1 and expires_at > now()", [id]);
    return rows[0]?.user_id ?? null;
  }
  const { getSupabaseServerClient } = await import("./supabase");
  const supabase = await getSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function loadSession(userId: string): Promise<Session | null> {
  const db = await getDb();
  const rows = await db.query<{
    email: string; display_name: string | null; deleted_at: Date | null; onboarding_completed_at: Date | null; is_demo: boolean;
    roles: AppRole[] | null; premium: boolean; partner_access: boolean;
  }>(
    `select u.email, p.display_name, p.deleted_at, p.onboarding_completed_at, p.is_demo,
       (select array_agg(role::text) from public.user_roles r where r.user_id = p.id) as roles,
       public.has_premium(p.id) as premium,
       exists (select 1 from public.partner_invitations i
               where i.partner_user_id = p.id and i.status = 'accepted' and public.has_premium(i.inviter_id)) as partner_access
     from public.profiles p join auth.users u on u.id = p.id where p.id = $1`,
    [userId],
  );
  const r = rows[0];
  if (!r || r.deleted_at) return null;
  const roles = (r.roles ?? []) as AppRole[];
  const effective: AppRole[] = [...roles];
  if (!effective.includes(r.premium ? "member" : "free_user")) effective.push(r.premium ? "member" : "free_user");
  return {
    userId,
    email: r.email,
    displayName: r.display_name,
    roles: effective,
    isPremium: r.premium,
    hasPartnerAccess: r.partner_access,
    onboardingCompleted: Boolean(r.onboarding_completed_at),
    isDemoAccount: r.is_demo,
  };
}

/** The signed-in user's session for this request, or null. Cached per request. */
export const getSession = cache(async (): Promise<Session | null> => {
  const id = await currentUserId();
  return id ? loadSession(id) : null;
});
