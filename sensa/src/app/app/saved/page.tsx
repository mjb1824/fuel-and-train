import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/guards";
import { listSaved } from "@/lib/services/member";
import { listLessons } from "@/lib/services/content";
import { PageTitle } from "@/components/app/AppShell";
import { LessonGrid } from "@/components/lesson/LessonCard";
import { EmptyState } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  const s = await requireSession();
  const ids = await listSaved(s.userId);
  const lessons = ids.length ? await listLessons({ ids }) : [];
  const ordered = ids.map((id) => lessons.find((l) => l.id === id)).filter((l) => l !== undefined);
  return (
    <>
      <PageTitle eyebrow="Saved" title="Your library" intro="Everything you have saved, in one private place." />
      <div className="mb-8"><ButtonLink href="/app/routines" variant="secondary">Organise into routines</ButtonLink></div>
      {ordered.length ? <LessonGrid lessons={ordered} /> : <EmptyState title="Nothing saved yet">Use “Save to my library” on any lesson.</EmptyState>}
    </>
  );
}
