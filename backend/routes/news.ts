import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { escapeHtml, pool } from "../config/db";
import { extractBearerClaims } from "../middleware/auth";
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

// WhatsApp / Social Open Graph SSR Preview -> redirects browsers to Flutter Web reader
newsRoutes.get("/s/:postId", async (c) => {
  const postId = c.req.param("postId");
  const cacheKey = `og:${postId}`;
  let post = await redisGetJson<{
    postId: string;
    headline: string;
    subHeading: string;
    imageUrl: string;
    district: string;
    mandal: string;
    brandName: string;
  }>(cacheKey);

  if (!post) {
    const { rows } = await pool.query(
      `SELECT post_id, headline, sub_heading, image_url, district, mandal, brand_name
       FROM news_posts WHERE post_id = $1 AND expire_at > NOW() LIMIT 1`,
      [postId]
    );
    if (rows.length > 0) {
      const r = rows[0];
      post = {
        postId: String(r.post_id),
        headline: String(r.headline || "నవనిధి లోకల్ న్యూస్"),
        subHeading: String(r.sub_heading || ""),
        imageUrl: String(r.image_url || ""),
        district: String(r.district || ""),
        mandal: String(r.mandal || ""),
        brandName: String(r.brand_name || ""),
      };
      await redisSetJson(cacheKey, post, 300);
    }
  }

  const brandDisplay = post?.brandName?.trim() || "నవనిధి లోకల్ న్యూస్";
  const webTarget = `https://web-gilt-seven-ao4wqrxv2v.vercel.app/#/news/${encodeURIComponent(postId)}`;
  const title = escapeHtml(post?.headline || brandDisplay);
  const desc = escapeHtml(
    post
      ? `${post.mandal} • ${post.district}${post.subHeading ? " — " + post.subHeading : ""} | ${brandDisplay}`
      : `తాజా స్థానిక వార్తలు — ${brandDisplay}`
  );
  const ogImageTag =
    post && post.imageUrl.startsWith("https://")
      ? `<meta property="og:image" content="${escapeHtml(post.imageUrl)}" />
  <meta name="twitter:image" content="${escapeHtml(post.imageUrl)}" />`
      : "";

  c.header("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
  return c.html(`<!doctype html>
<html lang="te">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${title}</title>
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="${escapeHtml(brandDisplay)}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:url" content="${escapeHtml(webTarget)}" />
  ${ogImageTag}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${desc}" />
  <script>window.location.replace(${JSON.stringify(webTarget)});</script>
</head>
<body style="font-family:sans-serif;background:#0f172a;color:#f8fafc;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;text-align:center;">
  <div>
    <h2 style="margin-bottom:8px;">${title}</h2>
    <p style="color:#94a3b8;margin-bottom:18px;">${desc}</p>
    <a href="${escapeHtml(webTarget)}" style="background:#dc2626;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">పూర్తి వార్త చదవండి →</a>
  </div>
</body>
</html>`);
});

// Public News Feed (15-day active filter, keyset cursor pagination + Redis cache)
newsRoutes.get("/news", async (c) => {
  const mandal = c.req.query("mandal") || "All";
  const cursor = (c.req.query("cursor") || "").trim();
  const rawLimit = Number(c.req.query("limit") || "10");
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 50) : 10;

  c.header("Cache-Control", "public, max-age=15, stale-while-revalidate=30");

  if (!cursor) {
    const ver = await redisGetVersion("ver:news");
    const cacheKey = `feed:v${ver}:${mandal}:${limit}`;
    const cached = await redisGetJson<{
      posts: unknown[];
      nextCursor: string | null;
      hasMore: boolean;
    }>(cacheKey);
    if (cached) {
      return c.json(cached);
    }

    const params: unknown[] = [];
    let whereClause = "WHERE expire_at > NOW() AND COALESCE(is_public_feed, TRUE) = TRUE";
    if (mandal !== "All") {
      params.push(mandal);
      whereClause += ` AND mandal = $${params.length}`;
    }
    params.push(limit + 1);

    const { rows } = await pool.query(
      `SELECT post_id, headline, sub_heading, body_text, image_url, district, mandal, reporter_name, reporter_phone, template, brand_name, is_public_feed, views_count, created_at, expire_at
       FROM news_posts ${whereClause}
       ORDER BY created_at DESC, post_id DESC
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
    await redisSetJson(cacheKey, payload, 45);
    return c.json(payload);
  }

  const sepIdx = cursor.lastIndexOf("|");
  const cursorTs = sepIdx > 0 ? cursor.slice(0, sepIdx) : cursor;
  const cursorId = sepIdx > 0 ? cursor.slice(sepIdx + 1) : "";

  const params: unknown[] = [];
  let whereClause = "WHERE expire_at > NOW() AND COALESCE(is_public_feed, TRUE) = TRUE";
  if (mandal !== "All") {
    params.push(mandal);
    whereClause += ` AND mandal = $${params.length}`;
  }
  params.push(cursorTs);
  const tsIdx = params.length;
  params.push(cursorId);
  const idIdx = params.length;
  whereClause += ` AND (created_at, post_id) < ($${tsIdx}::timestamptz, $${idIdx}::text)`;
  params.push(limit + 1);

  const { rows } = await pool.query(
    `SELECT post_id, headline, sub_heading, body_text, image_url, district, mandal, reporter_name, reporter_phone, template, brand_name, is_public_feed, views_count, created_at, expire_at
     FROM news_posts ${whereClause}
     ORDER BY created_at DESC, post_id DESC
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
  const postId = c.req.param("postId");
  const { rows } = await pool.query(
    `SELECT post_id, headline, sub_heading, body_text, image_url, district, mandal, reporter_name, reporter_phone, template, brand_name, is_public_feed, views_count, created_at, expire_at
     FROM news_posts WHERE post_id = $1 AND expire_at > NOW() LIMIT 1`,
    [postId]
  );
  if (rows.length === 0) return c.json({ error: "Post not found" }, 404);
  return c.json({ post: mapNewsRow(rows[0]) });
});

// Publish News Post (authenticated)
newsRoutes.post("/news", async (c) => {
  const claims = extractBearerClaims(c.req.header("Authorization"));
  if (!claims) return c.json({ error: "Unauthorized" }, 401);

  const body = await c.req.json<{
    headline: string;
    subHeading?: string;
    bodyText?: string;
    imageUrl?: string;
    district: string;
    mandal: string;
    reporterName: string;
    reporterPhone?: string;
    template?: string;
    brandName?: string;
  }>();

  if (!body.headline) return c.json({ error: "Headline required" }, 400);

  const userRes = await pool.query(
    `SELECT account_type, custom_brand_name FROM users WHERE uid = $1 LIMIT 1`,
    [claims.uid]
  );
  const userRow = userRes.rows[0] || {};
  const isPosterMaker = userRow.account_type === "poster_maker";
  const isPublicFeed = !isPosterMaker;
  const brandName = isPosterMaker
    ? String(userRow.custom_brand_name || body.brandName || "").trim()
    : "";

  const postId = randomUUID();
  const { rows } = await pool.query(
    `INSERT INTO news_posts (post_id, headline, sub_heading, body_text, image_url, district, mandal, reporter_uid, reporter_name, reporter_phone, template, is_public_feed, brand_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING post_id, headline, sub_heading, body_text, image_url, district, mandal, reporter_name, reporter_phone, template, brand_name, is_public_feed, views_count, created_at, expire_at`,
    [
      postId,
      body.headline.trim(),
      (body.subHeading || "").trim(),
      (body.bodyText || "").trim(),
      body.imageUrl || "",
      body.district,
      body.mandal,
      claims.uid,
      body.reporterName.trim(),
      (body.reporterPhone || "").trim(),
      body.template || "paperCut",
      isPublicFeed,
      brandName,
    ]
  );
  if (isPublicFeed) {
    await redisBumpVersion("ver:news");
  }
  return c.json({ post: mapNewsRow(rows[0]) }, 201);
});

// Increment News View Count (batched in Redis when configured, flushed periodically to Postgres)
newsRoutes.post("/news/:postId/view", async (c) => {
  const postId = c.req.param("postId");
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
        `SELECT ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, is_active, created_at
         FROM ads WHERE is_active = TRUE ORDER BY show_after_news ASC, created_at DESC`
      )
    : await pool.query(
        `SELECT ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, is_active, created_at
         FROM ads WHERE is_active = TRUE AND target_mandal IN ('All', $1)
         ORDER BY show_after_news ASC, created_at DESC`,
        [mandal]
      );
  const payload = { ads: rows.map(mapAdRow) };
  await redisSetJson(cacheKey, payload, 120);
  return c.json(payload);
});

// Public Districts & Mandals (managed by Admin, cached in Redis)
newsRoutes.get("/locations", async (c) => {
  c.header("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
  const ver = await redisGetVersion("ver:locations");
  const cacheKey = `loc:v${ver}`;
  const cached = await redisGetJson<{ locations: unknown[] }>(cacheKey);
  if (cached) return c.json(cached);

  const { rows } = await pool.query(
    `SELECT id, district, mandal, created_at FROM locations ORDER BY district ASC, mandal ASC`
  );
  const payload = {
    locations: rows.map((r) => ({
      id: r.id,
      district: r.district,
      mandal: r.mandal,
    })),
  };
  await redisSetJson(cacheKey, payload, 300);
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
