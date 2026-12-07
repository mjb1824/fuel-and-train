import { NextResponse } from "next/server";
import { track } from "@/lib/analytics";

/** Anonymous public page-view counter. The path is validated against an allowlist in track(). */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { path?: unknown };
    if (typeof body.path === "string" && body.path.length < 120) await track("page_view", body.path);
  } catch {
    // ignore malformed beacons
  }
  return new NextResponse(null, { status: 204 });
}
