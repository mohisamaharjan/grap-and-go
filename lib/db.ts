import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
export type Database = NodePgDatabase<typeof schema>;
let pool: Pool | null = null;
let database: Database | null = null;
function createDatabase(): Database {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set. Set it in .env.local (local) or the Vercel dashboard (production).");
  const useSsl = connectionString.includes("neon.tech") || connectionString.includes("sslmode=require");
  pool = new Pool({ connectionString, ssl: useSsl ? { rejectUnauthorized: false } : undefined });
  database = drizzle(pool, { schema });
  return database;
}
function getDatabase(): Database { return database ?? createDatabase(); }
/** Lazily-initialized Drizzle client. Safe to import at build time. */
export const db: Database = new Proxy({} as Database, {
  get(_t, prop) { const real = getDatabase(); const v = Reflect.get(real, prop); return typeof v === "function" ? v.bind(real) : v; },
});
export function isDbConfigured(): boolean { return Boolean(process.env.DATABASE_URL); }
export async function closeDb(): Promise<void> { const c = pool; pool = null; database = null; if (c) await c.end(); }
