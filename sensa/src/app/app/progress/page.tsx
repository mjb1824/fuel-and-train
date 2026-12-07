import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/guards";
import { getProgress, listSaved, listCheckIns, currentConsents } from "@/lib/services/member";
import { isEnabled } from "@/lib/services/admin";
import { deleteCheckInAction } from "@/app/actions/member";
import { PageTitle } from "@/components/app/AppShell";
import { CheckInForm } from "@/components/app/CheckInForm";
import { flagshipProgram } from "@/content/program";
import { getProgram } from "@/lib/services/content";

export const metadata: Metadata = { title: "Progress" };

export default async function ProgressPage() {
  const s = await requireSession();
  const [progress, saved, consents, checkinOn, program] = await Promise.all([
    getProgress(s.userId), listSaved(s.userId), currentConsents(s.userId), isEnabled("wellbeing_checkin"), getProgram(flagshipProgram.id),
  ]);
  const checkins = consents.health_data ? await listCheckIns(s.userId, 12) : [];
  const viewed = progress.filter((p) => p.status === "viewed");
  const minutes = Math.round(progress.reduce((a, p) => a + p.secondsSpent, 0) / 60);
  const viewedIds = new Set(viewed.map((p) => p.lessonId));
  const modules = program?.weeks.filter((w) => w.lessons.length && w.lessons.every((l) => viewedIds.has(l.id))).length ?? 0;
  const stats = [
    ["Lessons explored", viewed.length],
    ["Learning time", `${minutes} min`],
    ["Journey weeks fully explored", `${modules} of ${program?.weeks.length ?? 13}`],
    ["Saved resources", saved.length],
  ] as const;
  return (
    <>
      <PageTitle eyebrow="Progress" title="Your learning, at a glance" intro={<>These numbers show <strong className="font-medium text-ink">engagement with educational content only</strong>. They are not a measure of health or recovery, and there is no target to reach.</>} />
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-3xl border border-line bg-white p-5">
            <dt className="text-sm text-muted">{k}</dt>
            <dd className="mt-2 font-display text-4xl text-aubergine">{v}</dd>
          </div>
        ))}
      </dl>

      {checkinOn && (
        <section id="check-in" aria-labelledby="ci" className="mt-12 grid gap-8 lg:grid-cols-[1fr_0.9fr]">
          <div className="rounded-[var(--radius-card)] bg-lavender-soft/50 p-6">
            <h2 id="ci" className="text-3xl text-aubergine">Optional check-in</h2>
            <p className="mt-2 text-sm text-muted">Self-reported reflections, for you. Skip anything. SENSA does not draw medical conclusions from them.</p>
            <div className="mt-6"><CheckInForm hasConsent={consents.health_data} /></div>
          </div>
          <div>
            <h2 className="text-3xl text-aubergine">Your reflections over time</h2>
            {checkins.length === 0 ? <p className="mt-3 text-muted">No check-ins yet.</p> : (
              <ul className="mt-4 grid gap-3">
                {checkins.map((c) => (
                  <li key={c.id} className="rounded-2xl border border-line bg-white p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <time className="font-medium" dateTime={c.createdAt.toISOString()}>{new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(c.createdAt)}</time>
                      <form action={deleteCheckInAction}><input type="hidden" name="id" value={c.id} /><button className="min-h-11 px-2 text-muted underline">Delete</button></form>
                    </div>
                    <p className="mt-1 text-muted">
                      {(["wellbeing", "comfort", "confidence", "stress", "familiarity"] as const).filter((k) => c[k] !== null).map((k) => `${k} ${c[k]}/5`).join(" · ") || "No ratings"}
                    </p>
                    {c.note && <p className="mt-1">{c.note}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </>
  );
}
