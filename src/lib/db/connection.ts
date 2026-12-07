// Migrations need a direct connection, not Neon's pooler. Prefer the unpooled
// URL and fall back to stripping "-pooler" from the pooled host.
export function directDatabaseUrl(
  env: Record<string, string | undefined> = process.env,
) {
  const connection = env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL;
  if (!connection) throw new Error("DATABASE_URL is required.");
  return toDirectUrl(connection);
}

export function toDirectUrl(connection: string) {
  const url = new URL(connection);
  url.hostname = url.hostname.replace("-pooler.", ".");
  return url.toString();
}
