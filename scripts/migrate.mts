import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { directDatabaseUrl } from "../src/lib/db/connection";

nextEnv.loadEnvConfig(process.cwd());
const pool = new pg.Pool({ connectionString: directDatabaseUrl() });

try {
  await migrate(drizzle(pool), {
    migrationsFolder: fileURLToPath(new URL("../drizzle/", import.meta.url)),
  });
  console.log("Database migrations complete.");
} finally {
  await pool.end();
}
