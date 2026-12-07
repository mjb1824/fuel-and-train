import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

type Variant = "primary" | "secondary" | "ghost" | "light" | "danger";
const styles: Record<Variant, string> = {
  primary: "bg-aubergine text-white hover:bg-aubergine-deep",
  secondary: "border border-aubergine/30 text-aubergine hover:border-aubergine hover:bg-white/60",
  ghost: "text-aubergine hover:bg-aubergine/5",
  light: "bg-cream text-aubergine hover:bg-white",
  danger: "border border-danger/40 text-danger hover:bg-danger/5",
};
const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={cn(base, styles[variant], className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className, href, children, ...props }: ComponentProps<typeof Link> & { variant?: Variant; children: ReactNode }) {
  return (
    <Link href={href} className={cn(base, styles[variant], className)} {...props}>
      {children}
    </Link>
  );
}
