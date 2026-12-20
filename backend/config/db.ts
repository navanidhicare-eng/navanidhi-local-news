import { Pool } from "pg";
import { parseEnv } from "@neon/env";
import { attachDatabasePool } from "@neon/functions";
import config from "../../neon";

const env = parseEnv(config);

export const databaseUrl = env.postgres.databaseUrl;
export const pool = new Pool({ connectionString: databaseUrl, max: 5 });
attachDatabasePool(pool);

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
