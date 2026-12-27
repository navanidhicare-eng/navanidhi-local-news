import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { pool } from "../config/db";
import { extractBearerClaims } from "../middleware/auth";
import { rateLimit } from "../middleware/security";
import {
  getRedisConfig,
  redisBumpVersion,
  redisGetJson,
  redisGetVersion,
  redisHDel,
  redisHGetAll,
  redisHIncrBy,
  redisSetJson,
  redisShouldFlushViews,
} from "../services/redis";
import { mapAdRow, mapNewsRow } from "../utils/mappers";
import { createNewsSchema, sanitizeText } from "../utils/validation";

export const newsRoutes = new Hono();

export async function flushPendingViews(): Promise<number> {
  if (!getRedisConfig()) return 0;
  const pending = await redisHGetAll("views:pending");
  const entries = Object.entries(pending);
  if (entries.length === 0) return 0;

  const ids = entries.map(([id]) => id);
  const deltas = entries.map(([, d]) => d);
  await pool.query(
    `UPDATE news_posts AS p
     SET views_count = p.views_count + v.delta
     FROM unnest($1::text[], $2::int[]) AS v(post_id, delta)
     WHERE p.post_id = v.post_id`,
    [ids, deltas]
  );
  await redisHDel("views:pending", ids);
  return ids.length;
}

// Public News Feed (15-day active filter, keyset cursor pagination + Redis cache)
newsRoutes.get("/news", async (c) => {
  const mandal = c.req.query("mandal") || "All";
  const reporterUid = (c.req.query("reporterUid") || "").trim();
  const cursor = (c.req.query("cursor") || "").trim();
  const rawLimit = Number(c.req.query("limit") || "10");
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 50) : 10;

  c.header("Cache-Control", "public, max-age=15, stale-while-revalidate=30");

  if (!cursor) {
    const ver = await redisGetVersion("ver:news");
    const cacheKey = `feed:v${ver}:${mandal}:${limit}`;
    if (!reporterUid) {
      const cached = await redisGetJson<{
        posts: unknown[];
        nextCursor: string | null;
        hasMore: boolean;
      }>(cacheKey);
      if (cached) {
        return c.json(cached);
      }
    }

    const params: unknown[] = [];
    let whereClause = "WHERE np.expire_at > NOW() AND COALESCE(np.is_public_feed, TRUE) = TRUE";
    if (mandal !== "All") {
      params.push(mandal);
      whereClause += ` AND np.mandal = $${params.length}`;
    }
    if (reporterUid) {
      params.push(reporterUid);
      whereClause += ` AND np.reporter_uid = $${params.length}`;
    }
    params.push(limit + 1);

    const { rows } = await pool.query(
      `SELECT np.post_id, np.reporter_uid, np.headline, np.sub_heading, np.body_text, np.image_url, np.district, np.mandal, np.reporter_name, np.reporter_phone, u.photo_url AS reporter_photo_url, np.template, np.brand_name, np.is_public_feed, np.views_count, np.created_at, np.expire_at
       FROM news_posts np
       LEFT JOIN users u ON u.uid = np.reporter_uid
       ${whereClause}
       ORDER BY np.created_at DESC, np.post_id DESC
       LIMIT $${params.length}`,
      params
    );

    const hasMore = rows.length > limit;
    const slice = hasMore ? rows.slice(0, limit) : rows;
    const posts = slice.map(mapNewsRow);
    const last = slice.length > 0 ? slice[slice.length - 1] : null;
    const nextCursor = hasMore && last
      ? `${new Date(last.created_at as string).toISOString()}|${last.post_id}`
      : null;
    const payload = { posts, nextCursor, hasMore };
    if (!reporterUid) {
      await redisSetJson(cacheKey, payload, 45);
    }
    return c.json(payload);
  }

  const sepIdx = cursor.lastIndexOf("|");
  const cursorTs = sepIdx > 0 ? cursor.slice(0, sepIdx) : cursor;
  const cursorId = sepIdx > 0 ? cursor.slice(sepIdx + 1) : "";

  const params: unknown[] = [];
  let whereClause = "WHERE np.expire_at > NOW() AND COALESCE(np.is_public_feed, TRUE) = TRUE";
  if (mandal !== "All") {
    params.push(mandal);
    whereClause += ` AND np.mandal = $${params.length}`;
  }
  if (reporterUid) {
    params.push(reporterUid);
    whereClause += ` AND np.reporter_uid = $${params.length}`;
  }
  params.push(cursorTs);
  const tsIdx = params.length;
  params.push(cursorId);
  const idIdx = params.length;
  whereClause += ` AND (np.created_at, np.post_id) < ($${tsIdx}::timestamptz, $${idIdx}::text)`;
  params.push(limit + 1);

  const { rows } = await pool.query(
    `SELECT np.post_id, np.reporter_uid, np.headline, np.sub_heading, np.body_text, np.image_url, np.district, np.mandal, np.reporter_name, np.reporter_phone, u.photo_url AS reporter_photo_url, np.template, np.brand_name, np.is_public_feed, np.views_count, np.created_at, np.expire_at
     FROM news_posts np
     LEFT JOIN users u ON u.uid = np.reporter_uid
     ${whereClause}
     ORDER BY np.created_at DESC, np.post_id DESC
     LIMIT $${params.length}`,
    params
  );

  const hasMore = rows.length > limit;
  const slice = hasMore ? rows.slice(0, limit) : rows;
  const posts = slice.map(mapNewsRow);
  const last = slice.length > 0 ? slice[slice.length - 1] : null;
  const nextCursor = hasMore && last
    ? `${new Date(last.created_at as string).toISOString()}|${last.post_id}`
    : null;
  return c.json({ posts, nextCursor, hasMore });
});

// Single News Post by ID (supports both public posts and private Poster Maker share links)
newsRoutes.get("/news/:postId", async (c) => {
  const postId = c.req.param("postId") || "";
  if (!postId) return c.json({ error: "Invalid postId" }, 400);
  const { rows } = await pool.query(
    `SELECT np.post_id, np.reporter_uid, np.headline, np.sub_heading, np.body_text, np.image_url, np.district, np.mandal, np.reporter_name, np.reporter_phone, u.photo_url AS reporter_photo_url, np.template, np.brand_name, np.is_public_feed, np.views_count, np.created_at, np.expire_at
     FROM news_posts np
     LEFT JOIN users u ON u.uid = np.reporter_uid
     WHERE np.post_id = $1 AND np.expire_at > NOW() LIMIT 1`,
    [postId]
  );
  if (rows.length === 0) return c.json({ error: "Post not found" }, 404);
  return c.json({ post: mapNewsRow(rows[0]) });
});

// Publish News Post (authenticated + approved + active subscription)
newsRoutes.post("/news", async (c) => {
  const claims = extractBearerClaims(c.req.header("Authorization"));
  if (!claims) return c.json({ error: "Unauthorized" }, 401);

  const raw = await c.req.json().catch(() => null);
  const parsed = createNewsSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || "Invalid news input" }, 400);
  }
  const body = parsed.data;

  const userRes = await pool.query(
    `SELECT role, approval_status, is_subscribed, subscription_expiry, account_type, custom_brand_name, district, mandal
     FROM users WHERE uid = $1 LIMIT 1`,
    [claims.uid]
  );
  const userRow = userRes.rows[0];
  if (!userRow) return c.json({ error: "User not found" }, 404);

  if (userRow.role !== "admin") {
    if (userRow.approval_status !== "approved") {
      return c.json({ error: "Account not approved yet" }, 403);
    }
    const exp = userRow.subscription_expiry ? new Date(String(userRow.subscription_expiry)) : null;
    if (!userRow.is_subscribed || (exp && exp.getTime() < Date.now())) {
      return c.json({ error: "Active subscription required to publish news" }, 403);
    }
  }

  const isPosterMaker = userRow.account_type === "poster_maker";
  const isPublicFeed = !isPosterMaker;
  const brandName = isPosterMaker
    ? sanitizeText(String(userRow.custom_brand_name || body.brandName || ""), 80)
    : "";

  const registeredDistrict = sanitizeText(String(userRow.district || ""), 80);
  const registeredMandal = sanitizeText(String(userRow.mandal || ""), 80);
  const requestedDistrict = sanitizeText(body.district, 80);
  const requestedMandal = sanitizeText(body.mandal, 80);

  if (
    userRow.role !== "admin" &&
    !isPosterMaker &&
    registeredDistrict &&
    registeredMandal &&
    (requestedDistrict !== registeredDistrict || requestedMandal !== registeredMandal)
  ) {
    return c.json(
      {
        error:
          "మీరు రిజిస్టర్ అయిన మండలానికి మాత్రమే వార్తలు పోస్ట్ చేయగలరు. వేరే మండలం ఎంచుకోవడం సాధ్యం కాదు.",
      },
      403
    );
  }

  const postDistrict =
    userRow.role !== "admin" && !isPosterMaker && registeredDistrict
      ? registeredDistrict
      : requestedDistrict;
  const postMandal =
    userRow.role !== "admin" && !isPosterMaker && registeredMandal
      ? registeredMandal
      : requestedMandal;

  const postId = randomUUID();
  const { rows } = await pool.query(
    `INSERT INTO news_posts (post_id, headline, sub_heading, body_text, image_url, district, mandal, reporter_uid, reporter_name, reporter_phone, template, is_public_feed, brand_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING post_id, headline, sub_heading, body_text, image_url, district, mandal, reporter_name, reporter_phone, template, brand_name, is_public_feed, views_count, created_at, expire_at`,
    [
      postId,
      sanitizeText(body.headline, 240),
      sanitizeText(body.subHeading || "", 240),
      sanitizeText(body.bodyText || "", 5000),
      (body.imageUrl || "").trim(),
      postDistrict,
      postMandal,
      claims.uid,
      sanitizeText(body.reporterName, 80),
      sanitizeText(body.reporterPhone || "", 20),
      sanitizeText(body.template || "paperCut", 40),
      isPublicFeed,
      brandName,
    ]
  );
  if (isPublicFeed) {
    await redisBumpVersion("ver:news");
  }
  return c.json({ post: mapNewsRow(rows[0]) }, 201);
});

// Increment News View Count (rate-limited & batched in Redis when configured)
newsRoutes.post(
  "/news/:postId/view",
  rateLimit({ prefix: "view", maxRequests: 60, windowSeconds: 60 }),
  async (c) => {
  const postId = c.req.param("postId") || "";
  if (!postId) return c.json({ error: "Invalid postId" }, 400);
  if (getRedisConfig()) {
    const delta = await redisHIncrBy("views:pending", postId, 1);
    if (delta >= 25 || (await redisShouldFlushViews(60))) {
      await flushPendingViews().catch(() => 0);
    }
    return c.json({ queued: true, delta });
  }

  const { rows } = await pool.query(
    `UPDATE news_posts SET views_count = views_count + 1
     WHERE post_id = $1
     RETURNING views_count`,
    [postId]
  );
  if (rows.length === 0) return c.json({ error: "Post not found" }, 404);
  return c.json({ viewsCount: Number(rows[0].views_count) || 0 });
});

// Public Active Ads (for Home Feed & Shared View, cached in Redis)
newsRoutes.get("/ads", async (c) => {
  const mandal = c.req.query("mandal") || "All";
  c.header("Cache-Control", "public, max-age=30, stale-while-revalidate=60");

  const ver = await redisGetVersion("ver:ads");
  const cacheKey = `ads:v${ver}:${mandal}`;
  const cached = await redisGetJson<{ ads: unknown[] }>(cacheKey);
  if (cached) return c.json(cached);

  const { rows } = mandal === "All"
    ? await pool.query(
        `SELECT ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, extra_links, is_active, expire_at, created_at
         FROM ads
         WHERE is_active = TRUE AND (expire_at IS NULL OR expire_at > NOW())
         ORDER BY show_after_news ASC, created_at DESC`
      )
    : await pool.query(
        `SELECT ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, extra_links, is_active, expire_at, created_at
         FROM ads
         WHERE is_active = TRUE AND (expire_at IS NULL OR expire_at > NOW()) AND target_mandal IN ('All', $1)
         ORDER BY show_after_news ASC, created_at DESC`,
        [mandal]
      );
  const payload = { ads: rows.map(mapAdRow) };
  await redisSetJson(cacheKey, payload, 120);
  return c.json(payload);
});

// Public Districts & Mandals (managed by Admin, cached in Redis)
// Supports ?availableFor=reporter to exclude mandals that already have an active/pending Public Reporter
newsRoutes.get("/locations", async (c) => {
  const availableFor = c.req.query("availableFor");
  const onlyAvailable = availableFor === "reporter";
  c.header(
    "Cache-Control",
    onlyAvailable ? "no-store" : "public, max-age=60, stale-while-revalidate=120"
  );
  const ver = await redisGetVersion("ver:locations");
  const cacheKey = onlyAvailable ? `loc:avail:v${ver}` : `loc:v${ver}`;
  const cached = await redisGetJson<{ locations: unknown[] }>(cacheKey);
  if (cached) return c.json(cached);

  const { rows } = onlyAvailable
    ? await pool.query(
        `SELECT l.id, l.district, l.mandal, l.created_at
         FROM locations l
         WHERE NOT EXISTS (
           SELECT 1 FROM users u
           WHERE u.district = l.district
             AND u.mandal = l.mandal
             AND u.role = 'reporter'
             AND COALESCE(u.account_type, 'reporter') = 'reporter'
             AND u.approval_status IN ('pending', 'approved')
         )
         ORDER BY l.district ASC, l.mandal ASC`
      )
    : await pool.query(
        `SELECT id, district, mandal, created_at FROM locations ORDER BY district ASC, mandal ASC`
      );
  const payload = {
    locations: rows.map((r) => ({
      id: r.id,
      district: r.district,
      mandal: r.mandal,
    })),
  };
  await redisSetJson(cacheKey, payload, 120);
  return c.json(payload);
});

// Public Subscription Plan Prices (managed by Admin, cached in Redis)
newsRoutes.get("/settings/plans", async (c) => {
  c.header("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
  const ver = await redisGetVersion("ver:plans");
  const cacheKey = `plans:v${ver}`;
  const cached = await redisGetJson<{
    monthlyPrice: number;
    yearlyPrice: number;
    posterMonthlyPrice: number;
    posterYearlyPrice: number;
  }>(cacheKey);
  if (cached) return c.json(cached);

  const { rows } = await pool.query(
    `SELECT key, value FROM app_settings WHERE key IN ('monthly_price', 'yearly_price', 'poster_monthly_price', 'poster_yearly_price')`
  );
  let monthlyPrice = 99;
  let yearlyPrice = 999;
  let posterMonthlyPrice = 99;
  let posterYearlyPrice = 999;
  for (const r of rows) {
    if (r.key === "monthly_price") monthlyPrice = Math.max(1, Number(r.value) || 99);
    if (r.key === "yearly_price") yearlyPrice = Math.max(1, Number(r.value) || 999);
    if (r.key === "poster_monthly_price") posterMonthlyPrice = Math.max(1, Number(r.value) || 99);
    if (r.key === "poster_yearly_price") posterYearlyPrice = Math.max(1, Number(r.value) || 999);
  }
  const payload = { monthlyPrice, yearlyPrice, posterMonthlyPrice, posterYearlyPrice };
  await redisSetJson(cacheKey, payload, 300);
  return c.json(payload);
});

// Public Mobile App Version Check (OTA APK Update)
newsRoutes.get("/app/version", async (c) => {
  c.header("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
  const ver = await redisGetVersion("ver:app");
  const cacheKey = `app:version:v${ver}`;
  const cached = await redisGetJson<{
    version: string;
    buildNumber: number;
    apkUrl: string;
    forceUpdate: boolean;
  }>(cacheKey);
  if (cached) return c.json(cached);

  const { rows } = await pool.query(
    `SELECT key, value FROM app_settings
     WHERE key IN ('latest_app_version', 'latest_app_build', 'latest_apk_url', 'force_update')`
  );
  let version = "1.0.0";
  let buildNumber = 1;
  let apkUrl = "";
  let forceUpdate = false;
  for (const r of rows) {
    if (r.key === "latest_app_version") version = String(r.value || "1.0.0");
    if (r.key === "latest_app_build") buildNumber = Math.max(1, Number(r.value) || 1);
    if (r.key === "latest_apk_url") apkUrl = String(r.value || "");
    if (r.key === "force_update") forceUpdate = String(r.value) === "true";
  }
  const payload = { version, buildNumber, apkUrl, forceUpdate };
  await redisSetJson(cacheKey, payload, 300);
  return c.json(payload);
});
