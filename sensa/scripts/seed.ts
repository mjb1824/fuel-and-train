/**
 * Seeds catalogue data (collections, placeholder experts, lessons as drafts, programme, plans, flags, templates).
 * Demo accounts and sample activity are only created with --demo, and never when NODE_ENV=production.
 */
import { openDb } from "../src/lib/db/index";
import { migrate } from "../src/lib/db/migrate";
import { seed, DEMO_PASSWORD } from "../src/lib/db/seed";
import { hashPassword } from "../src/lib/auth/password";

async function main() {
  const demo = process.argv.includes("--demo");
  if (demo && process.env.NODE_ENV === "production") throw new Error("Refusing to create demo accounts in production.");
  const url = process.env.DATABASE_URL;
  const db = url ? await openDb({ kind: "pg", url }) : await openDb({ kind: "pglite", dataDir: process.env.SENSA_DATA_DIR ?? ".data/pglite" });
  await migrate(db);
  await seed(db, { demo, passwordHash: demo ? await hashPassword(DEMO_PASSWORD) : undefined });
  console.log(`Seed complete${demo ? " (with demo accounts)" : ""}.`);
  await db.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
