import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/app/AppShell";

export const metadata: Metadata = { title: "Support resources" };

export default function SupportPage() {
  return (
    <>
      <PageTitle eyebrow="Support" title="Support resources" intro="SENSA cannot assess symptoms or provide crisis support. These resources help you find people who can." />
      <div className="grid gap-5 md:grid-cols-2">
        {[
          ["If you need urgent help", "Contact your local emergency number, or go to your nearest emergency department, if you have severe pain, heavy bleeding, fever, or feel unsafe. [Country-specific numbers to be added and verified per launch market.]"],
          ["Finding a specialist", "Your general practitioner or gynaecologist can refer you to vulvar clinics, pelvic health physiotherapists and sex therapists. Professional bodies keep public registers. [Verified directories to be added per country.]"],
          ["Preparing for appointments", "Write down when symptoms happen, what helps or hurts, and your questions. Our lesson on preparing for appointments has a checklist."],
          ["Emotional support", "Persistent pain can affect mood. A GP, psychologist or counsellor can help. If you are having thoughts of harming yourself, contact a crisis line or emergency services now. [Crisis lines to be verified per country.]"],
        ].map(([t, d]) => (
          <section key={t} className="rounded-[var(--radius-card)] border border-line bg-white p-6">
            <h2 className="text-2xl text-aubergine">{t}</h2>
            <p className="mt-2 text-muted">{d}</p>
          </section>
        ))}
      </div>
      <p className="mt-8 text-sm">Questions about your account? <Link href="/contact" className="text-plum underline">Contact our support team</Link>.</p>
    </>
  );
}
