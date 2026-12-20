interface RedisConfig {
  url: string;
  token: string;
}

export function getRedisConfig(): RedisConfig | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL?.trim() || "").replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || "";
  if (!url || !token) return null;
  return { url, token };
}

async function redisCmd<T = unknown>(args: (string | number)[]): Promise<T | null> {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: T; error?: string };
    if (data.error) return null;
    return data.result ?? null;
  } catch {
    return null;
  }
}

export async function redisGetJson<T>(key: string): Promise<T | null> {
  const raw = await redisCmd<string>(["GET", key]);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function redisSetJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  await redisCmd(["SET", key, JSON.stringify(value), "EX", ttlSeconds]);
}

export async function redisGetVersion(versionKey: string): Promise<number> {
  const raw = await redisCmd<string>(["GET", versionKey]);
  return raw ? Number(raw) || 1 : 1;
}

export async function redisBumpVersion(versionKey: string): Promise<void> {
  await redisCmd(["INCR", versionKey]);
}

export async function redisHIncrBy(hashKey: string, field: string, delta = 1): Promise<number> {
  const val = await redisCmd<number>(["HINCRBY", hashKey, field, delta]);
  return Number(val) || 0;
}

export async function redisHGetAll(hashKey: string): Promise<Record<string, number>> {
  const flat = await redisCmd<string[]>(["HGETALL", hashKey]);
  if (!Array.isArray(flat) || flat.length === 0) return {};
  const out: Record<string, number> = {};
  for (let i = 0; i < flat.length - 1; i += 2) {
    const n = Number(flat[i + 1]);
    if (n > 0) out[flat[i]] = n;
  }
  return out;
}

export async function redisHDel(hashKey: string, fields: string[]): Promise<void> {
  if (fields.length === 0) return;
  await redisCmd(["HDEL", hashKey, ...fields]);
}

export async function redisShouldFlushViews(cooldownSeconds = 60): Promise<boolean> {
  const res = await redisCmd<string>(["SET", "views:flush_lock", "1", "EX", cooldownSeconds, "NX"]);
  return res === "OK";
}

export async function redisCheckRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number }> {
  const cfg = getRedisConfig();
  if (!cfg) return { allowed: true, remaining: maxRequests };
  const count = await redisCmd<number>(["INCR", key]);
  if (count === null) return { allowed: true, remaining: maxRequests };
  if (count === 1) {
    await redisCmd(["EXPIRE", key, windowSeconds]);
  }
  return {
    allowed: count <= maxRequests,
    remaining: Math.max(0, maxRequests - count),
  };
}
