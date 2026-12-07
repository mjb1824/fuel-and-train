import "server-only";
import type { Db } from "./index";
import { migrate } from "./migrate";
import { seed, DEMO_PASSWORD } from "./seed";
import { hashPassword } from "@/lib/auth/password";

/** Demo mode only: apply migrations and seed placeholder content and demo accounts. */
export async function bootstrapDemo(db: Db): Promise<void> {
  await migrate(db);
  await seed(db, { demo: true, passwordHash: await hashPassword(DEMO_PASSWORD) });
}
