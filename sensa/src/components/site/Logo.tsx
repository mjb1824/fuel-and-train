import Link from "next/link";
import { brand } from "@/config/brand";

export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <path d="M16 3c6 4 9 8.5 9 13.5S21 27 16 29C11 27 7 21.5 7 16.5S10 7 16 3Z" fill="#c2afca" />
      <path d="M16 9c3 2.5 4.5 5 4.5 7.8S18.6 22.5 16 24c-2.6-1.5-4.5-4.4-4.5-7.2S13 11.5 16 9Z" fill="#49384b" />
    </svg>
  );
}

export function Logo({ href = "/", tone = "dark" }: { href?: string; tone?: "dark" | "light" }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2 ${tone === "dark" ? "text-aubergine" : "text-cream"}`} aria-label={`${brand.name} home`}>
      <LogoMark />
      <span className="font-display text-2xl font-semibold tracking-[0.18em]">{brand.name}</span>
    </Link>
  );
}
