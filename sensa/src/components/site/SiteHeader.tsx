import Link from "next/link";
import { Logo } from "./Logo";
import { ButtonLink } from "@/components/ui/Button";
import type { Session } from "@/lib/types";

const nav = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/programs", label: "Programmes" },
  { href: "/learn", label: "Learn" },
  { href: "/experts", label: "Experts" },
  { href: "/pricing", label: "Membership" },
  { href: "/journal", label: "Journal" },
];

export function SiteHeader({ session }: { session: Session | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-ivory/90 backdrop-blur supports-[backdrop-filter]:bg-ivory/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Logo />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-7 text-sm font-medium text-ink">
            {nav.map((n) => (
              <li key={n.href}><Link className="hover:text-plum" href={n.href}>{n.label}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {session ? (
            <ButtonLink href="/app">Open my space</ButtonLink>
          ) : (
            <>
              <ButtonLink href="/signin" variant="ghost">Sign in</ButtonLink>
              <ButtonLink href="/register">Join SENSA</ButtonLink>
            </>
          )}
        </div>
        {/* Mobile menu: works without JavaScript */}
        <details className="group relative lg:hidden">
          <summary className="flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-medium" aria-label="Menu">
            <span aria-hidden="true" className="grid gap-1"><span className="block h-0.5 w-4 bg-ink" /><span className="block h-0.5 w-4 bg-ink" /></span>
            Menu
          </summary>
          <div className="absolute right-0 top-14 w-72 rounded-3xl border border-line bg-ivory p-4 shadow-[var(--shadow-soft)]">
            <nav aria-label="Main mobile">
              <ul className="grid gap-1">
                {nav.map((n) => (
                  <li key={n.href}><Link href={n.href} className="block rounded-xl px-3 py-3 text-base hover:bg-cream">{n.label}</Link></li>
                ))}
              </ul>
            </nav>
            <div className="mt-3 grid gap-2 border-t border-line pt-3">
              {session ? <ButtonLink href="/app">Open my space</ButtonLink> : (
                <>
                  <ButtonLink href="/register">Join SENSA</ButtonLink>
                  <ButtonLink href="/signin" variant="secondary">Sign in</ButtonLink>
                </>
              )}
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
