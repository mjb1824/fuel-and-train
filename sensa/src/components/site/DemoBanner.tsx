import Link from "next/link";

/** Always visible in demo mode so a demo can never be mistaken for the production service. */
export function DemoBanner() {
  return (
    <div role="note" className="bg-[#2b2130] px-4 py-2 text-center text-xs text-cream sm:text-sm">
      <strong className="font-semibold">Demo environment.</strong> Sample data, fictional accounts and placeholder content — nothing here is clinically reviewed medical guidance.{" "}
      <Link href="/signin" className="underline underline-offset-2">Demo accounts</Link>
    </div>
  );
}
