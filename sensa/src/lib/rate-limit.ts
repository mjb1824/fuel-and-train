import "server-only";
import { headers } from "next/headers";
import { env } from "@/lib/env";

/**
 * Fixed-window, in-memory rate limiting for auth and form endpoints.
 * Suitable for a single instance; use a shared store (e.g. Redis/Upstash) when
 * running several instances. The client IP is used only in memory, never stored.
 */
type Bucket = { count: number; resetAt: number };
const g = globalThis as typeof globalThis & { __sensaRate?: Map<string, Bucket> };
const buckets = (g.__sensaRate ??= new Map());

export function checkRate(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= limit;
}

export async function rateLimit(action: string, limit = 10, windowMs = 10 * 60_000): Promise<boolean> {
  // Automated test runs sign in many times from one address; only honoured in demo mode.
  if (env.demoMode && process.env.SENSA_E2E === "true") return true;
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  return checkRate(`${action}:${ip}`, limit, windowMs);
}
