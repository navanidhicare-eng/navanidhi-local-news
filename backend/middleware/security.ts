import type { Context, Next } from "hono";
import { cors } from "hono/cors";
import { redisCheckRateLimit } from "../services/redis";

const ALLOWED_ORIGINS = new Set([
  "https://web-gilt-seven-ao4wqrxv2v.vercel.app",
  "https://br-square-cherry-bigugedi-newsapi.compute.c-5.ap-southeast-1.aws.neon.tech",
]);

export const appCors = cors({
  origin: (origin) => {
    if (!origin) return "*";
    if (ALLOWED_ORIGINS.has(origin)) return origin;
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
      return origin;
    }
    return "https://web-gilt-seven-ao4wqrxv2v.vercel.app";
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
