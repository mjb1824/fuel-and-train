import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/guards";
import { listRoutines, listSaved } from "@/lib/services/member";
import { listLessons } from "@/lib/services/content";
import { isEnabled } from "@/lib/services/admin";
import { createRoutineAction, deleteRoutineAction, removeFromRoutineAction, addToRoutineAction } from "@/app/actions/member";
import { PageTitle } from "@/components/app/AppShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Card";
import { FORMAT_LABELS } from "@/lib/types";

export const metadata: Metadata = { title: "Routines" };

export default async function RoutinesPage() {
  const s = await requireSession();
  if (!(await isEnabled("routine_builder"))) notFound();
  const [routines, savedIds] = await Promise.all([listRoutines(s.userId), listSaved(s.userId)]);
  const ids = [...new Set([...routines.flatMap((r) => r.lessonIds), ...savedIds])];
  const lessons = ids.length ? await listLessons({ ids }) : [];
  const byId = new Map(lessons.map((l) => [l.id, l]));
  return (
    <>
      <PageTitle eyebrow="Routine builder" title="Your routines" intro="Group lessons you have saved by time of day, length or topic. Routines are suggestions to yourself — we never set a frequency, an intensity or a schedule for you." />
      <form action={createRoutineAction} className="mb-10 grid gap-3 rounded-3xl bg-cream p-5 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <label className="text-sm font-medium">Routine name<input name="name" required maxLength={80} placeholder="e.g. Morning calm" className="mt-1.5 block min-h-11 w-full rounded-xl border border-line bg-white px-4" /></label>
        <label className="text-sm font-medium">Time of day
          <select name="timeOfDay" className="mt-1.5 block min-h-11 rounded-xl border border-line bg-white px-3">
            <option value="any">Any time</option><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option>
          </select>
        </label>
        <Button type="submit">Create routine</Button>
      </form>
      {routines.length === 0 ? <EmptyState title="No routines yet">Create one above, then add lessons you have saved.</EmptyState> : (
        <ul className="grid gap-6">
          {routines.map((r) => {
            const items = r.lessonIds.map((id) => byId.get(id)).filter((l) => l !== undefined);
            const minutes = items.reduce((a, l) => a + l.durationMin, 0);
            const addable = savedIds.filter((id) => !r.lessonIds.includes(id)).map((id) => byId.get(id)).filter((l) => l !== undefined);
            return (
              <li key={r.id} className="rounded-[var(--radius-card)] border border-line bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-3xl text-aubergine">{r.name}</h2>
                    <p className="text-sm capitalize text-muted">{r.timeOfDay === "any" ? "Any time" : r.timeOfDay} · about {minutes} min</p>
                  </div>
                  <form action={deleteRoutineAction}><input type="hidden" name="routineId" value={r.id} /><Button variant="danger" type="submit">Delete routine</Button></form>
                </div>
                <ol className="mt-4 grid gap-2">
                  {items.map((l, i) => (
                    <li key={l.id} className="flex items-center justify-between gap-3 rounded-2xl bg-ivory px-4 py-3">
                      <span><span className="mr-2 text-muted">{i + 1}.</span><Link href={`/app/lesson/${l.slug}`} className="font-medium underline-offset-2 hover:underline">{l.title}</Link> <span className="text-sm text-muted">· {FORMAT_LABELS[l.format]} · {l.durationMin} min</span></span>
                      <form action={removeFromRoutineAction}><input type="hidden" name="routineId" value={r.id} /><input type="hidden" name="lessonId" value={l.id} /><button className="min-h-11 px-2 text-sm text-muted underline" aria-label={`Remove ${l.title} from ${r.name}`}>Remove</button></form>
                    </li>
                  ))}
                </ol>
                {addable.length > 0 && (
                  <form action={addToRoutineAction} className="mt-4 flex flex-wrap items-end gap-2">
                    <input type="hidden" name="routineId" value={r.id} />
                    <label className="text-sm">Add a saved lesson
                      <select name="lessonId" className="mt-1 block min-h-11 rounded-xl border border-line bg-white px-3">{addable.map((l) => <option key={l.id} value={l.id}>{l.title} ({l.durationMin} min)</option>)}</select>
                    </label>
                    <Button variant="secondary" type="submit">Add</Button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
