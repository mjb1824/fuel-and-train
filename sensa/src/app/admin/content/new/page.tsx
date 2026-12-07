import { requirePermission } from "@/lib/auth/guards";
import { listCollections } from "@/lib/services/content";
import { PageTitle } from "@/components/app/AppShell";
import { LessonEditorForm, EMPTY_EDITOR } from "@/components/admin/EditorForms";


export default async function NewContent() {
  await requirePermission("content.create");
  const collections = await listCollections();
  return (
    <>
      <PageTitle eyebrow="Content" title="New draft" intro="New content always starts as a draft. Health content requires clinical review before it can be published." />
      <div className="rounded-[var(--radius-card)] border border-line bg-white p-5"><LessonEditorForm values={EMPTY_EDITOR} collections={collections} area="admin" /></div>
    </>
  );
}
