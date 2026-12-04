import "server-only";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { lazy } from "@/lib/lazy";
import * as schema from "./db/schema";

function connect() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Missing required environment variable: DATABASE_URL");
  }
  const pool = new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
    allowExitOnIdle: true,
  });
  return { pool, db: drizzle(pool, { schema }) };
}

// Cached on globalThis so there is one pool per instance, even across dev hot
// reloads.
const globalForDb = globalThis as typeof globalThis & {
  bookfolkDb?: ReturnType<typeof connect>;
};
function getConnection() {
  globalForDb.bookfolkDb ??= connect();
  return globalForDb.bookfolkDb;
}

export const db = lazy(() => getConnection().db);
export const pool = lazy(() => getConnection().pool);
