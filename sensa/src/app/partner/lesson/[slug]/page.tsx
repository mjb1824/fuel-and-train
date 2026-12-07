import { LessonPage } from "@/components/lesson/LessonPage";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <LessonPage slug={slug} base="/partner/lesson" />;
}
