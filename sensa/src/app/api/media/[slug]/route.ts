import { NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { getSession } from "@/lib/auth/session";
import { getLesson } from "@/lib/services/content";
import { canAccessLesson } from "@/lib/entitlements";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";

/**
 * Returns a short-lived, signed playback token for paid media after a server-side
 * entitlement check. Integrate the chosen video provider (e.g. signed playback IDs)
 * in place of the placeholder response. See docs/INTEGRATIONS.md.
 */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = await getSession();
  const lesson = await getLesson(slug);
  if (!lesson) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!canAccessLesson(s, lesson).allowed) return NextResponse.json({ error: "Not entitled" }, { status: 403 });
  const db = await getDb();
  const [asset] = await db.query<{ provider: string; provider_asset_id: string | null; is_placeholder: boolean }>(
    "select provider, provider_asset_id, is_placeholder from public.media_assets where lesson_id = $1 limit 1", [lesson.id]);
  if (!asset || asset.is_placeholder || !asset.provider_asset_id) {
    return NextResponse.json({ placeholder: true }, { headers: { "Cache-Control": "no-store" } });
  }
  if (!env.videoSigningKey) return NextResponse.json({ error: "Video provider not configured" }, { status: 503 });
  const exp = Math.floor(Date.now() / 1000) + 600;
  const token = createHmac("sha256", env.videoSigningKey).update(`${asset.provider_asset_id}:${exp}`).digest("base64url");
  return NextResponse.json({ provider: asset.provider, assetId: asset.provider_asset_id, exp, token }, { headers: { "Cache-Control": "no-store" } });
}
