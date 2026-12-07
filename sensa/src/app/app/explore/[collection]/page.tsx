import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/guards";
import { getCollection, listLessons } from "@/lib/services/content";
import { PageTitle } from "@/components/app/AppShell";
import { LessonGrid } from "@/components/lesson/LessonCard";

export const metadata: Metadata = { title: "Collection" };

export default async function CollectionPage({ params }: { params: Promise<{ collection: string }> }) {
  const { collection } = await params;
  const s = await requireSession();
  const c = await getCollection(collection);
  if (!c) notFound();
  const lessons = await listLessons({ collectionId: c.id });
  const locked = new Set(lessons.filter((l) => l.accessTier === "premium" && !s.isPremium).map((l) => l.id));
  return (
    <>
      <p className="text-sm"><Link href="/app/explore" className="text-plum underline underline-offset-2">← All collections</Link></p>
      <PageTitle eyebrow="Collection" title={c.title} intro={c.description} />
      {c.id === "difficult-days" && (
        <p role="note" className="mb-8 rounded-2xl bg-cream p-4 text-sm">If you are in severe pain, notice new symptoms, or feel unsafe, contact a healthcare professional or your local emergency number. These resources are general education and cannot assess your situation.</p>
      )}
      <LessonGrid lessons={lessons} lockedIds={locked} />
    </>
  );
}
