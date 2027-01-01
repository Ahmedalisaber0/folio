import { mkdirSync } from "node:fs";
import { SCHEMA_AND_SEED } from "./schema";

/** The small surface the app needs, so Postgres and embedded PGlite are interchangeable. */
export interface Db {
  query<T>(sql: string, params?: unknown[]): Promise<T[]>;
}

export async function createEmbeddedDb(dataDir?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const client = await PGlite.create(dataDir);
  await client.exec(SCHEMA_AND_SEED);
  return {
    query: async <T>(sql: string, params: unknown[] = []) =>
      (await client.query<T>(sql, params)).rows,
  };
}

async function createPostgresDb(connectionString: string): Promise<Db> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString, max: 3 });
  // An idle connection dropped by the server must not crash the process.
  pool.on("error", (error) => console.error("Postgres pool error", error));
  await pool.query(SCHEMA_AND_SEED);
  return {
    query: async <T>(sql: string, params: unknown[] = []) =>
      (await pool.query(sql, params)).rows as T[],
  };
}

const globalDb = globalThis as unknown as { folioDb?: Promise<Db> };

/** One database handle per process; it survives hot reloads in development. */
export function getDb(): Promise<Db> {
  if (!globalDb.folioDb) {
    const url = process.env.DATABASE_URL;
    if (!url && process.env.VERCEL) {
      return Promise.reject(new Error("DATABASE_URL must be set: Vercel's disk is not persistent."));
    }
    globalDb.folioDb = (url ? createPostgresDb(url) : createEmbeddedDb(".data/pglite")).catch((error) => {
      globalDb.folioDb = undefined; // let the next request retry
      throw error;
    });
  }
  return globalDb.folioDb;
}
