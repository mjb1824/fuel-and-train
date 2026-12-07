import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";

export async function GET() {
  try {
    const db = await getDb();
    await db.query("select 1");
    return NextResponse.json({ ok: true, mode: env.demoMode ? "demo" : "production" });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
