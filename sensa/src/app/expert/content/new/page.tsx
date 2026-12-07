import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/rbac";
import { listCollections } from "@/lib/services/content";
import { PageTitle } from "@/components/app/AppShell";
import { LessonEditorForm, EMPTY_EDITOR } from "@/components/admin/EditorForms";

export default async function NewExpertDraft() {
  const s = await requirePermission("expert.portal");
  if (!can(s.roles, "content.create")) notFound();
  const collections = await listCollections();
  return (
    <>
      <PageTitle eyebrow="Expert portal" title="New draft lesson" intro="Drafts are private to you and the editorial team until reviewed and published." />
      <div className="rounded-[var(--radius-card)] border border-line bg-white p-5"><LessonEditorForm values={EMPTY_EDITOR} collections={collections} area="expert" /></div>
    </>
  );
}
