import { openDb } from "../src/lib/db/index";
import { migrate } from "../src/lib/db/migrate";

async function main() {
  const db = process.env.DATABASE_URL
    ? await openDb({ kind: "pg", url: process.env.DATABASE_URL })
    : await openDb({ kind: "pglite", dataDir: null });
  console.log(await migrate(db));
  console.log(await db.query("select count(*)::int as n from pg_tables where schemaname in ('public','private_health')"));
  await db.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
