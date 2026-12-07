import "server-only";
import { env, assertProductionConfig } from "@/lib/env";

export interface Queryable {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Run a script of one or more statements without parameters. */
  exec(sql: string): Promise<void>;
}

export interface Db extends Queryable {
  tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

type Global = typeof globalThis & { __sensaDb?: Promise<Db> };
const g = globalThis as Global;

async function createPglite(dataDir: string | null): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = dataDir ? new PGlite(dataDir) : new PGlite();
  await pg.waitReady;
  const wrap = (q: { query: typeof pg.query; exec: typeof pg.exec }): Queryable => ({
    async query<T>(sql: string, params: unknown[] = []) {
      const res = await q.query<T>(sql, params as never[]);
      return res.rows;
    },
    async exec(sql: string) {
      await q.exec(sql);
    },
  });
  return {
    ...wrap(pg),
    tx: (fn) => pg.transaction((t) => fn(wrap(t))),
    close: () => pg.close(),
  };
}

async function createPg(url: string): Promise<Db> {
  const { Pool, types } = await import("pg");
  types.setTypeParser(20, (v: string) => Number(v)); // bigint counts as numbers
  const pool = new Pool({ connectionString: url, max: 10, ssl: url.includes("localhost") ? false : { rejectUnauthorized: false } });
  return {
    async query<T>(sql: string, params: unknown[] = []) {
      const res = await pool.query(sql, params);
      return res.rows as T[];
    },
    async exec(sql: string) {
      await pool.query(sql);
    },
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const result = await fn({
          async query<T>(sql: string, params: unknown[] = []) {
            return (await client.query(sql, params)).rows as T[];
          },
          async exec(sql: string) {
            await client.query(sql);
          },
        });
        await client.query("commit");
        return result;
      } catch (e) {
        await client.query("rollback");
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

/** Build a database handle. Tests use `:memory:` PGlite instances via this function. */
export async function openDb(opts: { kind: "pglite"; dataDir: string | null } | { kind: "pg"; url: string }): Promise<Db> {
  return opts.kind === "pglite" ? createPglite(opts.dataDir) : createPg(opts.url);
}

export function getDb(): Promise<Db> {
  if (!g.__sensaDb) {
    g.__sensaDb = (async () => {
      assertProductionConfig();
      if (env.demoMode && !env.databaseUrl) {
        const fs = await import("node:fs");
        fs.mkdirSync(env.dataDir, { recursive: true });
        const db = await openDb({ kind: "pglite", dataDir: env.dataDir });
        const { bootstrapDemo } = await import("@/lib/db/bootstrap");
        await bootstrapDemo(db);
        return db;
      }
      const db = await openDb({ kind: "pg", url: env.databaseUrl! });
      if (env.demoMode) {
        const { bootstrapDemo } = await import("@/lib/db/bootstrap");
        await bootstrapDemo(db);
      }
      return db;
    })();
    g.__sensaDb.catch(() => {
      g.__sensaDb = undefined;
    });
  }
  return g.__sensaDb;
}

/** For tests: inject a database handle. */
export function setDbForTesting(db: Db | undefined): void {
  g.__sensaDb = db ? Promise.resolve(db) : undefined;
}

/**
 * Run queries as the signed-in user. Switches to the `authenticated` role and sets
 * the JWT subject so the row-level security policies in db/migrations apply.
 */
export async function asUser<T>(userId: string, fn: (q: Queryable) => Promise<T>, db?: Db): Promise<T> {
  const handle = db ?? (await getDb());
  return handle.tx(async (q) => {
    await q.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
    await q.query("set local role authenticated");
    return fn(q);
  });
}

/** Run as an anonymous visitor (RLS applies with no subject). */
export async function asAnon<T>(fn: (q: Queryable) => Promise<T>, db?: Db): Promise<T> {
  const handle = db ?? (await getDb());
  return handle.tx(async (q) => {
    await q.query("select set_config('request.jwt.claim.sub', '', true)");
    await q.query("set local role anon");
    return fn(q);
  });
}
