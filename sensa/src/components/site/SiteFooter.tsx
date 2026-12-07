import Link from "next/link";
import { brand } from "@/config/brand";
import { Logo } from "./Logo";

const groups = [
  { title: "Explore", links: [["How it works", "/how-it-works"], ["Programmes", "/programs"], ["Education hubs", "/learn"], ["Journal", "/journal"], ["Membership", "/pricing"]] },
  { title: "About", links: [["About SENSA", "/about"], ["Our experts", "/experts"], ["Research & approach", "/research"], ["For professionals", "/for-professionals"], ["Partner resources", "/partner-resources"]] },
  { title: "Help", links: [["FAQ", "/faq"], ["Contact", "/contact"], ["Accessibility", "/legal/accessibility"], ["Cookie preferences", "/legal/cookies"]] },
  { title: "Legal", links: [["Privacy policy", "/legal/privacy"], ["Terms", "/legal/terms"], ["Medical disclaimer", "/legal/medical-disclaimer"]] },
];

export function SiteFooter() {
  return (
    <footer className="on-dark mt-24 bg-aubergine text-cream">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Logo tone="light" />
            <p className="mt-4 max-w-sm text-cream/85">{brand.tagline}</p>
            <p className="mt-6 max-w-sm text-sm text-cream/75">
              {brand.name} provides education and wellbeing resources. It does not diagnose, treat or replace care from qualified healthcare professionals. If you need urgent help, contact your local emergency services.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {groups.map((g) => (
              <nav key={g.title} aria-label={g.title}>
                <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-lavender">{g.title}</h2>
                <ul className="mt-4 grid gap-2 text-sm">
                  {g.links.map(([label, href]) => (
                    <li key={href}><Link href={href} className="text-cream/90 hover:text-white">{label}</Link></li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <p className="mt-14 border-t border-cream/15 pt-6 text-xs text-cream/70">
          © {new Date().getFullYear()} {brand.legalEntity}. Adults 18+ only. Provisional brand; content shown is in development.
        </p>
      </div>
    </footer>
  );
}
