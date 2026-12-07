import "server-only";
import Stripe from "stripe";
import { env, stripeConfigured } from "@/lib/env";

/**
 * Stripe client. Returns null when Stripe is not configured; live keys are refused
 * unless STRIPE_ALLOW_LIVE_MODE=true, so the platform stays in test mode until
 * the business is ready to accept payments.
 */
let client: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (!stripeConfigured()) return null;
  client ??= new Stripe(env.stripeSecretKey!, { appInfo: { name: "sensa-platform" } });
  return client;
}

export function stripeMode(): "test" | "live" | "unconfigured" {
  if (!stripeConfigured()) return "unconfigured";
  return env.stripeSecretKey!.startsWith("sk_live_") ? "live" : "test";
}
