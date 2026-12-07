import { openDb, setDbForTesting, type Db } from "@/lib/db";
import { migrate } from "@/lib/db/migrate";
import { seed, DEMO_ACCOUNTS } from "@/lib/db/seed";

export async function freshDemoDb(): Promise<{ db: Db; users: Record<string, string> }> {
  const db = await openDb({ kind: "pglite", dataDir: null });
  await migrate(db, process.cwd());
  // A fixed cheap hash: these tests do not sign in.
  await seed(db, { demo: true, passwordHash: "scrypt$x$y" });
  setDbForTesting(db);
  const rows = await db.query<{ id: string; email: string }>("select id, email from auth.users");
  const users: Record<string, string> = {};
  for (const a of DEMO_ACCOUNTS) users[a.email.split("@")[0]] = rows.find((r) => r.email === a.email)!.id;
  return { db, users };
}
