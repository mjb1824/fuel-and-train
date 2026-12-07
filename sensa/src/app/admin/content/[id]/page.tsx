import { requirePermission } from "@/lib/auth/guards";
import { ContentEditor } from "@/components/admin/ContentEditor";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("content.view_drafts");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  return <ContentEditor id={id} area="admin" />;
}
