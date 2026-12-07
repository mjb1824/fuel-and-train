import fs from "node:fs";
import path from "node:path";
import type { Db } from "./index";

function readSqlDir(dir: string): { name: string; sql: string }[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((name) => ({ name, sql: fs.readFileSync(path.join(dir, name), "utf8") }));
}

/** Apply pending migrations. The local auth shim is applied only where Supabase's auth schema is absent. */
export async function migrate(db: Db, root = process.cwd()): Promise<string[]> {
  const applied: string[] = [];
  const [{ exists }] = await db.query<{ exists: boolean }>("select to_regclass('auth.users') is not null as exists");
  if (!exists) {
    for (const f of readSqlDir(path.join(root, "db/shim"))) {
      await db.exec(f.sql);
      applied.push(`shim/${f.name}`);
    }
  }
  await db.query("create table if not exists public._migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await db.query<{ name: string }>("select name from public._migrations")).map((r) => r.name));
  for (const f of readSqlDir(path.join(root, "db/migrations"))) {
    if (done.has(f.name)) continue;
    await db.tx(async (q) => {
      await q.exec(f.sql);
      await q.query("insert into public._migrations (name) values ($1)", [f.name]);
    });
    applied.push(f.name);
  }
  return applied;
}
