import type { Context, Next } from "hono";
import { cors } from "hono/cors";
import { redisCheckRateLimit } from "../services/redis";

function getConfiguredOrigins(): Set<string> {
  const origins = new Set<string>();
  const envLists = [
    process.env.ALLOWED_ORIGINS,
    process.env.SITE_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
  ];
  for (const raw of envLists) {
    if (!raw) continue;
    for (const item of raw.split(",")) {
      const trimmed = item.trim().replace(/\/+$/, "");
      if (trimmed) origins.add(trimmed);
    }
  }
  for (const host of [
    process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    const clean = host?.trim();
    if (clean) origins.add(`https://${clean}`);
  }
  return origins;
}

export const appCors = cors({
  origin: (origin, c) => {
    if (!origin) return "*";
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
      return origin;
    }
    if (getConfiguredOrigins().has(origin)) {
      return origin;
    }
    const reqHost = c.req.header("x-forwarded-host") || c.req.header("host");
    if (reqHost && (origin === `https://${reqHost}` || origin === `http://${reqHost}`)) {
      return origin;
    }
    return "";
  },
});

export async function securityHeaders(c: Context, next: Next) {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
}

export function rateLimit(opts: {
  prefix: string;
  maxRequests: number;
  windowSeconds: number;
}) {
  return async (c: Context, next: Next) => {
    const ip =
      c.req.header("cf-connecting-ip") ||
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const key = `rl:${opts.prefix}:${ip}`;
    const { allowed, remaining } = await redisCheckRateLimit(
      key,
      opts.maxRequests,
      opts.windowSeconds
    );
    c.header("X-RateLimit-Remaining", String(remaining));
    if (!allowed) {
      return c.json(
        { error: "Too many requests. Please try again in a minute." },
        429
      );
    }
    await next();
  };
}
