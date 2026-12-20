import { Pool } from "pg";

declare global {
  var __pgPool: Pool | undefined;
}

function getNormalizedDbUrl(): string {
  const raw = process.env.DATABASE_URL || "";
  return raw.replace(/([?&]sslmode=)require\b/i, "$1verify-full");
}

export const pool =
  globalThis.__pgPool ||
  new Pool({
    connectionString: getNormalizedDbUrl(),
    max: 5,
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__pgPool = pool;
}
