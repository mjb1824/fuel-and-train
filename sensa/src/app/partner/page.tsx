import { requireSession } from "@/lib/auth/guards";
import { listLessons } from "@/lib/services/content";
import { partnerContext } from "@/lib/services/partners";
import { PageTitle } from "@/components/app/AppShell";
import { LessonGrid } from "@/components/lesson/LessonCard";
import { EmptyState } from "@/components/ui/Card";

export default async function PartnerHome() {
  const s = await requireSession();
  const ctx = await partnerContext(s.userId);
  const active = s.hasPartnerAccess || s.isPremium;
  const lessons = active ? await listLessons({ partnerOnly: true }) : [];
  return (
    <>
      <PageTitle eyebrow="Partner Academy" title="Supporting someone you love" intro={<>{ctx?.inviterName ? `${ctx.inviterName} invited you here. ` : ""}Education for partners about pelvic pain, listening without fixing, boundaries and intimacy without pressure. This account is yours alone: you cannot see the inviting person’s information, and they cannot see what you view.</>} />
      {active ? <LessonGrid lessons={lessons} base="/partner/lesson" /> : <EmptyState title="Access paused">The invitation that gave you access has ended. Your account remains yours; you can delete it under Account.</EmptyState>}
    </>
  );
}
