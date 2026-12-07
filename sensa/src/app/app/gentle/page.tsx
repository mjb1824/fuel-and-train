import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/guards";
import { listLessons } from "@/lib/services/content";
import { PageTitle } from "@/components/app/AppShell";
import { LessonGrid } from "@/components/lesson/LessonCard";

export const metadata: Metadata = { title: "Something gentle" };

export default async function GentlePage() {
  await requireSession();
  const lessons = (await listLessons({ gentleOnly: true })).filter((l) => !l.hasPrerequisites && l.format !== "exercise_demo");
  return (
    <>
      <PageTitle eyebrow="Something gentle" title="Low-intensity, nothing to achieve" intro="Short relaxation, grounding and reflection. Nothing physical or invasive. Choose one, or simply rest." />
      <LessonGrid lessons={lessons} />
    </>
  );
}
