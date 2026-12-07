import type { ReactNode } from "react";
import { cn } from "./cn";

const tones = {
  neutral: "bg-cream text-ink",
  plum: "bg-lavender-soft text-aubergine",
  sage: "bg-sage-soft text-success",
  warn: "bg-terracotta-soft text-[#6b3324]",
  dark: "bg-aubergine text-white",
} as const;

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: keyof typeof tones; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>{children}</span>;
}
