/** Applies SQL migrations to DATABASE_URL (or the local demo PGlite database when unset). */
import { openDb } from "../src/lib/db/index";
import { migrate } from "../src/lib/db/migrate";

async function main() {
  const url = process.env.DATABASE_URL;
  const db = url ? await openDb({ kind: "pg", url }) : await openDb({ kind: "pglite", dataDir: process.env.SENSA_DATA_DIR ?? ".data/pglite" });
  const applied = await migrate(db);
  console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Database is up to date.");
  await db.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
