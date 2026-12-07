import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { audit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { track } from "@/lib/analytics";

/**
 * Partner access. A partner gets a separate account with Partner Academy access
 * only. Nothing about the inviting member (goals, check-ins, progress, history,
 * saved items, routines) is reachable from a partner account: no query in this
 * module or any partner page reads the inviter's data. Only the inviter's
 * display name can be shared, and only if the inviter turns that on.
 */
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export interface Invitation { id: string; inviteeEmail: string; status: string; createdAt: Date; expiresAt: Date; shareDisplayName: boolean }

export async function listInvitations(inviterId: string): Promise<Invitation[]> {
  const db = await getDb();
  const rows = await db.query<{ id: string; invitee_email: string; status: string; created_at: Date; expires_at: Date; share_display_name: boolean }>(
    "select id, invitee_email, status, created_at, expires_at, share_display_name from public.partner_invitations where inviter_id = $1 and status in ('pending','accepted') order by created_at desc",
    [inviterId],
  );
  return rows.map((r) => ({ id: r.id, inviteeEmail: r.invitee_email, status: r.status, createdAt: r.created_at, expiresAt: r.expires_at, shareDisplayName: r.share_display_name }));
}

export async function createInvitation(inviterId: string, inviteeEmail: string, shareDisplayName: boolean): Promise<{ link: string }> {
  const db = await getDb();
  const [{ premium }] = await db.query<{ premium: boolean }>("select public.has_premium($1) as premium", [inviterId]);
  if (!premium) throw new Error("Partner invitations are part of Premium membership.");
  const [flag] = await db.query<{ enabled: boolean }>("select enabled from public.feature_flags where key = 'partner_access'");
  if (!flag?.enabled) throw new Error("Partner access is not available right now.");
  const active = await listInvitations(inviterId);
  if (active.length >= 1) throw new Error("You can have one active partner invitation. Revoke the current one first.");
  const token = randomBytes(32).toString("base64url");
  await db.query(
    "insert into public.partner_invitations (inviter_id, invitee_email, token_hash, share_display_name) values ($1, $2, $3, $4)",
    [inviterId, inviteeEmail, hashToken(token), shareDisplayName],
  );
  const [inviter] = await db.query<{ display_name: string | null }>("select display_name from public.profiles where id = $1", [inviterId]);
  const link = `${env.siteUrl}/invite/${token}`;
  await sendEmail(inviteeEmail, "partner_invite", { inviter: shareDisplayName && inviter?.display_name ? inviter.display_name : "Someone", link });
  await track("partner_invited");
  return { link };
}

export async function findInvitation(token: string): Promise<{ id: string; inviterName: string | null; status: string; expired: boolean; inviteeEmail: string } | null> {
  const db = await getDb();
  const [r] = await db.query<{ id: string; status: string; expires_at: Date; share_display_name: boolean; display_name: string | null; invitee_email: string }>(
    `select i.id, i.status, i.expires_at, i.share_display_name, p.display_name, i.invitee_email from public.partner_invitations i
     join public.profiles p on p.id = i.inviter_id where i.token_hash = $1`,
    [hashToken(token)],
  );
  if (!r) return null;
  return { id: r.id, status: r.status, expired: r.expires_at < new Date(), inviterName: r.share_display_name ? r.display_name : null, inviteeEmail: r.invitee_email };
}

export async function acceptInvitation(token: string, partnerUserId: string): Promise<void> {
  const db = await getDb();
  await db.tx(async (q) => {
    const [inv] = await q.query<{ id: string; inviter_id: string; status: string; expires_at: Date }>(
      "select id, inviter_id, status, expires_at from public.partner_invitations where token_hash = $1 for update",
      [hashToken(token)],
    );
    if (!inv || inv.status !== "pending" || inv.expires_at < new Date()) throw new Error("This invitation is no longer valid.");
    if (inv.inviter_id === partnerUserId) throw new Error("You cannot accept your own invitation.");
    await q.query("update public.partner_invitations set status = 'accepted', partner_user_id = $2, accepted_at = now() where id = $1", [inv.id, partnerUserId]);
    await q.query("insert into public.user_roles (user_id, role) values ($1, 'partner') on conflict do nothing", [partnerUserId]);
    await audit(partnerUserId, "partner.accept", { type: "invitation", id: inv.id }, {}, q);
  });
}

/** Revocable at any time by the inviting member. */
export async function revokeInvitation(inviterId: string, invitationId: string): Promise<void> {
  const db = await getDb();
  await db.tx(async (q) => {
    const [inv] = await q.query<{ partner_user_id: string | null }>(
      "update public.partner_invitations set status = 'revoked', revoked_at = now() where id = $1 and inviter_id = $2 and status in ('pending','accepted') returning partner_user_id",
      [invitationId, inviterId],
    );
    if (inv?.partner_user_id) {
      const [other] = await q.query("select 1 from public.partner_invitations where partner_user_id = $1 and status = 'accepted'", [inv.partner_user_id]);
      if (!other) await q.query("delete from public.user_roles where user_id = $1 and role = 'partner'", [inv.partner_user_id]);
    }
    await audit(inviterId, "partner.revoke", { type: "invitation", id: invitationId }, {}, q);
  });
}

/** What a partner may know about the person who invited them: at most a display name. */
export async function partnerContext(partnerUserId: string): Promise<{ inviterName: string | null } | null> {
  const db = await getDb();
  const [r] = await db.query<{ share_display_name: boolean; display_name: string | null }>(
    `select i.share_display_name, p.display_name from public.partner_invitations i join public.profiles p on p.id = i.inviter_id
     where i.partner_user_id = $1 and i.status = 'accepted' limit 1`,
    [partnerUserId],
  );
  if (!r) return null;
  return { inviterName: r.share_display_name ? r.display_name : null };
}
