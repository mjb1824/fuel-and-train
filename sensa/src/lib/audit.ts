import "server-only";
import type { Queryable } from "@/lib/db";
import { getDb } from "@/lib/db";

/** Append-only log of sensitive administrative operations. Never include health data in `meta`. */
export async function audit(
  actorId: string | null,
  action: string,
  target?: { type: string; id: string },
  meta: Record<string, unknown> = {},
  q?: Queryable,
): Promise<void> {
  const handle = q ?? (await getDb());
  await handle.query(
    "insert into public.audit_logs (actor_id, action, target_type, target_id, meta) values ($1, $2, $3, $4, $5)",
    [actorId, action, target?.type ?? null, target?.id ?? null, JSON.stringify(meta)],
  );
}
