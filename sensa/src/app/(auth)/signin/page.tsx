import type { Metadata } from "next";
import { env } from "@/lib/env";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/db/seed";
import { SignInForm } from "@/components/site/AuthForms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="text-5xl text-aubergine">Welcome back</h1>
      <p className="mt-3 text-muted">Sign in to your private learning space.</p>
      <div className="mt-8"><SignInForm next={next} /></div>
      {env.demoMode && (
        <section aria-labelledby="demo-accounts" className="mt-10 rounded-3xl border border-dashed border-plum/40 bg-white p-5">
          <h2 id="demo-accounts" className="font-sans text-sm font-semibold text-aubergine">Development-only demo accounts</h2>
          <p className="mt-1 text-sm text-muted">Password for all: <code className="rounded bg-cream px-1.5 py-0.5">{DEMO_PASSWORD}</code>. These accounts exist only in demo mode.</p>
          <ul className="mt-3 grid gap-1.5 text-sm">
            {DEMO_ACCOUNTS.map((a) => (
              <li key={a.email}><code className="text-ink">{a.email}</code> <span className="text-muted">— {a.label}</span></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
