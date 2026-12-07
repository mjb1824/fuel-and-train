import type { Metadata } from "next";
import { LessonPage } from "@/components/lesson/LessonPage";

export const metadata: Metadata = { title: "Lesson" };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <LessonPage slug={slug} base="/app/lesson" />;
}
