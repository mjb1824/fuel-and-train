import "server-only";
import { getDb } from "@/lib/db";

/**
 * Whether expert/clinical-review claims may be shown in marketing copy: only once at
 * least one real (non-placeholder) expert with a verified credential is published.
 */
export async function hasVerifiedExperts(): Promise<boolean> {
  const db = await getDb();
  const [r] = await db.query<{ ok: boolean }>(
    `select exists (select 1 from public.experts e join public.expert_credentials c on c.expert_id = e.id
       where e.published and not e.is_placeholder and c.verified) as ok`,
  );
  return r.ok;
}
