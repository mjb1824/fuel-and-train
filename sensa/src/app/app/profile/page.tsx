import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/guards";
import { getPreferences, currentConsents } from "@/lib/services/member";
import { PageTitle } from "@/components/app/AppShell";
import { PreferencesForm, FeedbackForm } from "@/components/app/ProfileForms";
import { signOutEverywhereAction } from "@/app/actions/member";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const s = await requireSession();
  const [prefs, consents] = await Promise.all([getPreferences(s.userId), currentConsents(s.userId)]);
  const links = [
    ["/app/profile/privacy", "Privacy & data", "Consent, your saved interests, export, deletion"],
    ["/app/profile/subscription", "Membership", s.isPremium ? "Manage or cancel your membership" : "Free account — see Premium"],
    ["/app/profile/partner", "Partner access", "Invite a partner to the Partner Academy"],
    ["/app/routines", "Routines", "Your saved routines"],
    ["/app/support", "Support resources", "Finding professional and emotional support"],
  ];
  return (
    <>
      <PageTitle eyebrow="Profile" title="Your account" intro={<>Signed in as <span className="font-medium text-ink">{s.email}</span>{s.isPremium ? " · Premium" : " · Free"}</>} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {links.map(([href, t, d]) => (
          <li key={href}><Link href={href} className="block rounded-3xl border border-line bg-white p-5 hover:border-plum"><span className="block font-display text-2xl text-aubergine">{t}</span><span className="text-sm text-muted">{d}</span></Link></li>
        ))}
      </ul>
      <section aria-labelledby="prefs" className="mt-12 rounded-[var(--radius-card)] border border-line bg-white p-6">
        <h2 id="prefs" className="text-3xl text-aubergine">Preferences</h2>
        <div className="mt-6"><PreferencesForm displayName={s.displayName ?? ""} learningPrefs={prefs.learningPrefs} timePref={prefs.timePref} discreet={prefs.discreetNotifications} productEmail={consents.product_email} /></div>
      </section>
      <section aria-labelledby="sec" className="mt-8 rounded-[var(--radius-card)] border border-line bg-white p-6">
        <h2 id="sec" className="text-3xl text-aubergine">Sessions & security</h2>
        <p className="mt-2 text-sm text-muted">Signed in on a shared or lost device? Sign out everywhere. Multifactor authentication is available once production authentication is enabled.</p>
        <form action={signOutEverywhereAction} className="mt-4"><Button variant="secondary" type="submit">Sign out on all devices</Button></form>
      </section>
      <section aria-labelledby="fb" className="mt-8 rounded-[var(--radius-card)] bg-cream p-6">
        <h2 id="fb" className="text-3xl text-aubergine">Tell us how we are doing</h2>
        <div className="mt-4"><FeedbackForm /></div>
      </section>
    </>
  );
}
