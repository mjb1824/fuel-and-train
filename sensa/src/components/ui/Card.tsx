import type { ReactNode } from "react";
import { cn } from "./cn";

export function Card({ children, className, as: As = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "article" | "li" }) {
  return <As className={cn("rounded-[var(--radius-card)] border border-line/70 bg-white p-6 shadow-[var(--shadow-soft)]", className)}>{children}</As>;
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-8", className)}>{children}</div>;
}

export function SectionHeading({ eyebrow, title, intro, className, as: As = "h2" }: { eyebrow?: string; title: ReactNode; intro?: ReactNode; className?: string; as?: "h1" | "h2" }) {
  return (
    <div className={cn("max-w-2xl", className)}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <As className={cn("mt-2 text-aubergine", As === "h1" ? "text-5xl sm:text-6xl" : "text-4xl sm:text-5xl")}>{title}</As>
      {intro && <div className="mt-4 text-lg text-muted">{intro}</div>}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-line bg-white/50 p-8 text-center">
      <p className="font-display text-2xl text-aubergine">{title}</p>
      {children && <div className="mt-2 text-muted">{children}</div>}
    </div>
  );
}
