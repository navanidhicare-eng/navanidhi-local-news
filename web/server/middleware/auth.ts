import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { pool } from "../config/db";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is required.");
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return timingSafeEqual(derived, storedBuf);
}

export function signToken(payload: { uid: string; role: string }): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30 })
  ).toString("base64url");
  const sig = createHmac("sha256", getJwtSecret()).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token: string): { uid: string; role: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = createHmac("sha256", getJwtSecret()).update(`${header}.${body}`).digest("base64url");
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      uid: string;
      role: string;
      exp: number;
    };
    if (data.exp < Math.floor(Date.now() / 1000)) return null;
    return { uid: data.uid, role: data.role };
  } catch {
    return null;
  }
}

export function extractBearerClaims(authHeader: string | undefined) {
  return verifyToken((authHeader || "").replace(/^Bearer\s+/i, ""));
}

export async function requireAdmin(authHeader: string | undefined): Promise<string | null> {
  const claims = extractBearerClaims(authHeader);
  if (!claims) return null;
  const { rows } = await pool.query(`SELECT role FROM users WHERE uid = $1 LIMIT 1`, [claims.uid]);
  if (rows.length === 0 || rows[0].role !== "admin") return null;
  return claims.uid;
}
