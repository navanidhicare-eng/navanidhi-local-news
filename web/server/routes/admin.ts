import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { pool } from "../config/db";
import { hashPassword, requireAdmin } from "../middleware/auth";
import { getCashfreeEnv } from "../services/cashfree";
import { deletePublicR2Url, getR2StorageStats } from "../services/r2";
import { getRedisConfig, redisBumpVersion, redisGetJson, redisGetVersion, redisSetJson } from "../services/redis";
import { mapAdRow, mapUserRow } from "../utils/mappers";
import { createAdSchema, sanitizeText } from "../utils/validation";
import { flushPendingViews } from "./news";

export const adminRoutes = new Hono();

async function cleanupExpiredNewsMedia(): Promise<number> {
  const { rows } = await pool.query(
    `DELETE FROM news_posts
     WHERE expire_at <= NOW()
     RETURNING image_url`
  );
  for (const r of rows) {
    await deletePublicR2Url(r.image_url as string);
  }
  const { rowCount: closedAds } = await pool.query(
    `UPDATE ads SET is_active = FALSE
     WHERE is_active = TRUE AND expire_at IS NOT NULL AND expire_at <= NOW()`
  );
  if ((closedAds || 0) > 0) {
    await redisBumpVersion("ver:ads");
  }
  const { rowCount: closedTechs } = await pool.query(
    `UPDATE technicians SET status = 'PAUSED'
     WHERE status = 'ACTIVE' AND expire_at IS NOT NULL AND expire_at <= NOW()`
  );
  if ((closedTechs || 0) > 0) {
    await redisBumpVersion("ver:services");
  }
  const { rowCount: closedJobs } = await pool.query(
    `UPDATE local_jobs SET status = 'PAUSED'
     WHERE status = 'ACTIVE' AND expire_at IS NOT NULL AND expire_at <= NOW()`
  );
  if ((closedJobs || 0) > 0) {
    await redisBumpVersion("ver:jobs");
  }
  const { rowCount: closedBiz } = await pool.query(
    `UPDATE business_listings SET status = 'PAUSED'
     WHERE status = 'ACTIVE' AND expire_at IS NOT NULL AND expire_at <= NOW()`
  );
  if ((closedBiz || 0) > 0) {
    await redisBumpVersion("ver:directory");
  }
  const { rowCount: closedRentals } = await pool.query(
    `UPDATE rentals SET status = 'PAUSED'
     WHERE status = 'ACTIVE' AND expire_at IS NOT NULL AND expire_at <= NOW()`
  );
  if ((closedRentals || 0) > 0) {
    await redisBumpVersion("ver:rentals");
  }
  return rows.length;
}

async function isAuthorizedCleanup(authHeader: string | undefined): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) return true;
  return Boolean(await requireAdmin(authHeader));
}

adminRoutes.get("/admin/cleanup-expired", async (c) => {
  if (!(await isAuthorizedCleanup(c.req.header("Authorization")))) {
    return c.json({ error: "Admin access required" }, 403);
  }
  const deleted = await cleanupExpiredNewsMedia();
  return c.json({ deleted });
});

adminRoutes.post("/admin/cleanup-expired", async (c) => {
  if (!(await isAuthorizedCleanup(c.req.header("Authorization")))) {
    return c.json({ error: "Admin access required" }, 403);
  }
  const deleted = await cleanupExpiredNewsMedia();
  return c.json({ deleted });
});

adminRoutes.get("/admin/ads", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const { rows } = await pool.query(
    `SELECT ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, extra_links, is_active, expire_at, created_at
     FROM ads ORDER BY created_at DESC`
  );
  return c.json({ ads: rows.map(mapAdRow) });
});

adminRoutes.post("/admin/ads", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const raw = await c.req.json().catch(() => null);
  const parsed = createAdSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || "Invalid ad input" }, 400);
  }
  const body = parsed.data;

  const adId = randomUUID();
  const adType = body.adType || "fullpage";
  const showAfterNews = Math.max(0, body.showAfterNews ?? 4);
  const extraImages = (body.extraImages || []).filter((u) => u.length > 0).slice(0, 9);
  const extraLinks = (body.extraLinks || []).slice(0, extraImages.length).map((u) => (u || "").trim());

  let expireAt: Date | null = null;
  if (body.expireAt) {
    const rawDate = body.expireAt.length === 10 ? `${body.expireAt}T23:59:59+05:30` : body.expireAt;
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) {
      return c.json({ error: "Invalid expireAt date" }, 400);
    }
    expireAt = d;
  } else if (body.durationDays && body.durationDays > 0) {
    expireAt = new Date(Date.now() + body.durationDays * 86400000);
  } else if (
    adType === "birthday" ||
    adType === "anniversary" ||
    adType === "condolence"
  ) {
    // Auto-expire Birthday, Anniversary, and Vardhanthi/Condolence wishes after 1 day
    expireAt = new Date(Date.now() + 86400000);
  }

  const { rows } = await pool.query(
    `INSERT INTO ads (ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, extra_links, is_active, expire_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11)
     RETURNING ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, extra_links, is_active, expire_at, created_at`,
    [
      adId,
      body.imageUrl.trim(),
      sanitizeText(body.title || "", 120),
      (body.clickUrl || "").trim(),
      sanitizeText(body.targetMandal || "All", 80),
      adType,
      showAfterNews,
      JSON.stringify(extraImages),
      JSON.stringify(extraLinks),
      body.isActive ?? true,
      expireAt,
    ]
  );
  await redisBumpVersion("ver:ads");
  return c.json({ ad: mapAdRow(rows[0]) }, 201);
});

adminRoutes.patch("/admin/ads/:adId", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const adId = c.req.param("adId");
  const body = await c.req.json<{
    isActive?: boolean;
    extendDays?: number;
    clearExpiry?: boolean;
    imageUrl?: string;
    title?: string;
    clickUrl?: string;
    targetMandal?: string;
    adType?: string;
    showAfterNews?: number;
    extraImages?: string[];
    extraLinks?: string[];
    durationDays?: number | null;
    expireAt?: string | null;
  }>();

  let rows;
  if (body.clearExpiry) {
    const res = await pool.query(
      `UPDATE ads SET expire_at = NULL, is_active = TRUE WHERE ad_id = $1
       RETURNING ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, extra_links, is_active, expire_at, created_at`,
      [adId]
    );
    rows = res.rows;
  } else if (typeof body.extendDays === "number" && body.extendDays > 0) {
    const days = Math.min(3650, Math.floor(body.extendDays));
    const res = await pool.query(
      `UPDATE ads
       SET expire_at = GREATEST(COALESCE(expire_at, NOW()), NOW()) + ($1 || ' days')::INTERVAL,
           is_active = TRUE
       WHERE ad_id = $2
       RETURNING ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, extra_links, is_active, expire_at, created_at`,
      [days, adId]
    );
    rows = res.rows;
  } else if (
    body.imageUrl !== undefined ||
    body.title !== undefined ||
    body.clickUrl !== undefined ||
    body.targetMandal !== undefined ||
    body.adType !== undefined ||
    body.showAfterNews !== undefined ||
    body.extraImages !== undefined ||
    body.extraLinks !== undefined ||
    body.durationDays !== undefined ||
    body.expireAt !== undefined
  ) {
    const parsed = createAdSchema.safeParse({
      imageUrl: body.imageUrl,
      title: body.title,
      clickUrl: body.clickUrl,
      targetMandal: body.targetMandal,
      adType: body.adType,
      showAfterNews: body.showAfterNews,
      extraImages: body.extraImages,
      extraLinks: body.extraLinks,
      isActive: body.isActive,
      durationDays: body.durationDays,
      expireAt: body.expireAt,
    });
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message || "Invalid ad input" }, 400);
    }
    const d = parsed.data;
    const extraImages = (d.extraImages || []).filter((u) => u.length > 0).slice(0, 9);
    const extraLinks = (d.extraLinks || []).slice(0, extraImages.length).map((u) => (u || "").trim());
    let expireAt: Date | null | undefined = undefined;
    if (d.expireAt === null && d.durationDays === null) {
      expireAt = null;
    } else if (d.expireAt) {
      const rawDate = d.expireAt.length === 10 ? `${d.expireAt}T23:59:59+05:30` : d.expireAt;
      const dt = new Date(rawDate);
      if (Number.isNaN(dt.getTime())) {
        return c.json({ error: "Invalid expireAt date" }, 400);
      }
      expireAt = dt;
    } else if (d.durationDays && d.durationDays > 0) {
      expireAt = new Date(Date.now() + d.durationDays * 86400000);
    }

    const res =
      expireAt !== undefined
        ? await pool.query(
            `UPDATE ads
             SET image_url = $1, title = $2, click_url = $3, target_mandal = $4,
                 ad_type = $5, show_after_news = $6, extra_images = $7::jsonb,
                 extra_links = $8::jsonb, is_active = $9, expire_at = $10
             WHERE ad_id = $11
             RETURNING ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, extra_links, is_active, expire_at, created_at`,
            [
              d.imageUrl,
              d.title || "",
              d.clickUrl || "",
              d.targetMandal || "All",
              d.adType || "fullpage",
              Math.max(0, d.showAfterNews ?? 4),
              JSON.stringify(extraImages),
              JSON.stringify(extraLinks),
              d.isActive ?? true,
              expireAt,
              adId,
            ]
          )
        : await pool.query(
            `UPDATE ads
             SET image_url = $1, title = $2, click_url = $3, target_mandal = $4,
                 ad_type = $5, show_after_news = $6, extra_images = $7::jsonb,
                 extra_links = $8::jsonb, is_active = $9
             WHERE ad_id = $10
             RETURNING ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, extra_links, is_active, expire_at, created_at`,
            [
              d.imageUrl,
              d.title || "",
              d.clickUrl || "",
              d.targetMandal || "All",
              d.adType || "fullpage",
              Math.max(0, d.showAfterNews ?? 4),
              JSON.stringify(extraImages),
              JSON.stringify(extraLinks),
              d.isActive ?? true,
              adId,
            ]
          );
    rows = res.rows;
  } else {
    const res = await pool.query(
      `UPDATE ads SET is_active = $1 WHERE ad_id = $2
       RETURNING ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, is_active, expire_at, created_at`,
      [Boolean(body.isActive), adId]
    );
    rows = res.rows;
  }
  if (rows.length === 0) return c.json({ error: "Ad not found" }, 404);
  await redisBumpVersion("ver:ads");
  return c.json({ ad: mapAdRow(rows[0]) });
});

adminRoutes.delete("/admin/ads/:adId", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const adId = c.req.param("adId");
  const { rows } = await pool.query(
    `DELETE FROM ads WHERE ad_id = $1 RETURNING image_url, extra_images`,
    [adId]
  );
  if (rows.length > 0) {
    await deletePublicR2Url(rows[0].image_url as string);
    const extras = Array.isArray(rows[0].extra_images) ? rows[0].extra_images : [];
    for (const u of extras) {
      await deletePublicR2Url(String(u));
    }
  }
  await redisBumpVersion("ver:ads");
  return c.json({ deleted: true });
});

adminRoutes.delete("/admin/news/:postId", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const postId = c.req.param("postId");
  const { rows } = await pool.query(
    `DELETE FROM news_posts WHERE post_id = $1 RETURNING image_url`,
    [postId]
  );
  if (rows.length > 0) {
    await deletePublicR2Url(rows[0].image_url as string);
  }
  await redisBumpVersion("ver:news");
  return c.json({ deleted: true });
});

adminRoutes.post("/admin/locations", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const body = await c.req.json<{ district: string; mandal: string }>();
  const district = (body.district || "").trim();
  const mandal = (body.mandal || "").trim();
  if (!district || !mandal) {
    return c.json({ error: "District and mandal are required" }, 400);
  }

  const id = randomUUID();
  try {
    const { rows } = await pool.query(
      `INSERT INTO locations (id, district, mandal)
       VALUES ($1, $2, $3)
       RETURNING id, district, mandal`,
      [id, district, mandal]
    );
    await redisBumpVersion("ver:locations");
    return c.json({ location: rows[0] }, 201);
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr.code === "23505") {
      return c.json({ error: "This district & mandal already exists" }, 409);
    }
    throw err;
  }
});

adminRoutes.delete("/admin/locations/:id", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const id = c.req.param("id");
  await pool.query(`DELETE FROM locations WHERE id = $1`, [id]);
  await redisBumpVersion("ver:locations");
  return c.json({ deleted: true });
});

adminRoutes.put("/admin/settings/plans", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const body = await c.req.json<{
    monthlyPrice: number;
    yearlyPrice: number;
    posterMonthlyPrice?: number;
    posterYearlyPrice?: number;
  }>();
  const monthlyPrice = Math.max(1, Math.trunc(Number(body.monthlyPrice) || 99));
  const yearlyPrice = Math.max(1, Math.trunc(Number(body.yearlyPrice) || 999));
  const posterMonthlyPrice = Math.max(1, Math.trunc(Number(body.posterMonthlyPrice) || 99));
  const posterYearlyPrice = Math.max(1, Math.trunc(Number(body.posterYearlyPrice) || 999));

  await pool.query(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('monthly_price', $1, NOW()), ('yearly_price', $2, NOW()),
            ('poster_monthly_price', $3, NOW()), ('poster_yearly_price', $4, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [String(monthlyPrice), String(yearlyPrice), String(posterMonthlyPrice), String(posterYearlyPrice)]
  );
  await redisBumpVersion("ver:plans");
  return c.json({ monthlyPrice, yearlyPrice, posterMonthlyPrice, posterYearlyPrice });
});

adminRoutes.get("/admin/settings/cashfree", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);
  const env = await getCashfreeEnv();
  return c.json({ env });
});

adminRoutes.put("/admin/settings/cashfree", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);
  const body = await c.req.json<{ env: string }>();
  const env = body.env === "production" ? "production" : "sandbox";
  await pool.query(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('cashfree_env', $1, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [env]
  );
  return c.json({ env });
});

adminRoutes.get("/admin/stats", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);
  await flushPendingViews().catch(() => 0);

  const [reportersRes, subsRes, newsRes, adsRes, locRes, recentReporters] =
    await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS count FROM users WHERE role = 'reporter'`),
      pool.query(
        `SELECT COUNT(*)::int AS count FROM users
         WHERE role = 'reporter'
           AND is_subscribed = TRUE
           AND (subscription_expiry IS NULL OR subscription_expiry > NOW())`
      ),
      pool.query(`SELECT COUNT(*)::int AS count FROM news_posts WHERE expire_at > NOW()`),
      pool.query(
        `SELECT COUNT(*)::int AS count FROM ads
         WHERE is_active = TRUE AND (expire_at IS NULL OR expire_at > NOW())`
      ),
      pool.query(`SELECT COUNT(DISTINCT district)::int AS districts, COUNT(*)::int AS mandals FROM locations`),
      pool.query(
        `SELECT uid, name, email, phone, district, mandal, is_subscribed, created_at
         FROM users WHERE role = 'reporter'
         ORDER BY created_at DESC LIMIT 10`
      ),
    ]);

  return c.json({
    totalReporters: reportersRes.rows[0].count,
    activeSubscriptions: subsRes.rows[0].count,
    activeNews: newsRes.rows[0].count,
    activeAds: adsRes.rows[0].count,
    totalDistricts: locRes.rows[0].districts,
    totalMandals: locRes.rows[0].mandals,
    recentReporters: recentReporters.rows,
  });
});

adminRoutes.get("/admin/system-health", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const forceRefresh = c.req.query("refresh") === "1";

  const dbStart = Date.now();
  const [dbMetaRes, tablesRes, activityRes] = await Promise.all([
    pool.query(
      `SELECT pg_database_size(current_database())::bigint AS db_bytes,
              (SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database()) AS connections`
    ),
    pool.query(
      `SELECT relname AS table_name,
              pg_total_relation_size(relid)::bigint AS total_bytes,
              n_live_tup::bigint AS row_count
       FROM pg_stat_user_tables
       ORDER BY pg_total_relation_size(relid) DESC
       LIMIT 8`
    ),
    pool.query(
      `SELECT
         (SELECT COUNT(*)::int FROM news_posts WHERE created_at >= NOW() - INTERVAL '24 hours') AS posts_24h,
         (SELECT COALESCE(SUM(views_count), 0)::bigint FROM news_posts WHERE expire_at > NOW()) AS total_views,
         (SELECT COUNT(*)::int FROM users WHERE role = 'reporter' AND approval_status = 'pending') AS pending_approvals,
         (SELECT COUNT(*)::int FROM users WHERE role = 'reporter' AND created_at >= NOW() - INTERVAL '24 hours') AS paid_orders_24h`
    ),
  ]);
  const dbLatencyMs = Date.now() - dbStart;

  const redisConfigured = Boolean(getRedisConfig());
  let redisLatencyMs: number | null = null;
  if (redisConfigured) {
    const rStart = Date.now();
    await redisGetVersion("ver:news");
    redisLatencyMs = Date.now() - rStart;
  }

  let r2Stats = !forceRefresh
    ? await redisGetJson<Awaited<ReturnType<typeof getR2StorageStats>> & { checkedAt: string }>("admin:r2stats")
    : null;
  let r2LatencyMs: number | null = null;
  if (!r2Stats) {
    const r2Start = Date.now();
    const fresh = await getR2StorageStats();
    r2LatencyMs = Date.now() - r2Start;
    r2Stats = { ...fresh, checkedAt: new Date().toISOString() };
    await redisSetJson("admin:r2stats", r2Stats, 300);
  }

  const dbBytes = Number(dbMetaRes.rows[0]?.db_bytes || 0);
  const dbLimitBytes = 512 * 1024 * 1024; // Neon Free Tier: 512 MB
  const r2LimitBytes = 10 * 1024 * 1024 * 1024; // Cloudflare R2 Free Tier: 10 GB

  return c.json({
    database: {
      usedBytes: dbBytes,
      limitBytes: dbLimitBytes,
      connections: Number(dbMetaRes.rows[0]?.connections || 0),
      latencyMs: dbLatencyMs,
      tables: tablesRes.rows.map((t) => ({
        name: String(t.table_name),
        bytes: Number(t.total_bytes || 0),
        rows: Number(t.row_count || 0),
      })),
    },
    storage: {
      ...r2Stats,
      limitBytes: r2LimitBytes,
      latencyMs: r2LatencyMs,
    },
    redis: {
      configured: redisConfigured,
      latencyMs: redisLatencyMs,
    },
    activity: {
      posts24h: Number(activityRes.rows[0]?.posts_24h || 0),
      totalViews: Number(activityRes.rows[0]?.total_views || 0),
      pendingApprovals: Number(activityRes.rows[0]?.pending_approvals || 0),
      paidOrders24h: Number(activityRes.rows[0]?.paid_orders_24h || 0),
    },
  });
});

adminRoutes.get("/admin/reporters", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const { rows } = await pool.query(
    `SELECT uid, email, name, designation, phone, photo_url, district, mandal, role,
            is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
            payment_proof_url, payment_plan, approval_status, created_at, terms_accepted_at, terms_version,
            account_type, custom_brand_name
     FROM users WHERE role = 'reporter' ORDER BY created_at DESC`
  );
  return c.json({ reporters: rows.map((r) => mapUserRow(r, true)) });
});

adminRoutes.patch("/admin/reporters/:uid/approval", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const uid = c.req.param("uid");
  const body = await c.req.json<{ approvalStatus: "approved" | "rejected" }>();
  if (body.approvalStatus !== "approved" && body.approvalStatus !== "rejected") {
    return c.json({ error: "Invalid approvalStatus" }, 400);
  }

  const { rows } = await pool.query(
    `UPDATE users
     SET approval_status = $1,
         is_subscribed = CASE WHEN $1 = 'approved' THEN TRUE ELSE FALSE END,
         subscription_expiry = CASE
           WHEN $1 = 'approved' AND payment_plan = 'yearly' THEN NOW() + interval '365 days'
           WHEN $1 = 'approved' THEN NOW() + interval '30 days'
           ELSE subscription_expiry
         END
     WHERE uid = $2
     RETURNING uid, approval_status, is_subscribed, subscription_expiry`,
    [body.approvalStatus, uid]
  );
  if (rows.length === 0) return c.json({ error: "Reporter not found" }, 404);
  await redisBumpVersion("ver:locations");
  return c.json({ reporter: rows[0] });
});

adminRoutes.post("/admin/reporters", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const body = await c.req.json<{
    name?: string;
    email?: string;
    password?: string;
    phone?: string;
    district?: string;
    mandal?: string;
    accountType?: string;
    customBrandName?: string;
    paymentPlan?: string;
    durationDays?: number;
  }>().catch(() => null);

  const name = sanitizeText(body?.name || "", 80);
  const email = (body?.email || "").trim().toLowerCase();
  const password = body?.password || "";
  const phone = sanitizeText(body?.phone || "", 20);
  const district = sanitizeText(body?.district || "", 80);
  const mandal = sanitizeText(body?.mandal || "", 80);
  const accountType = body?.accountType === "poster_maker" ? "poster_maker" : "reporter";
  const customBrandName =
    accountType === "poster_maker" ? sanitizeText(body?.customBrandName || "", 80) : "";
  const paymentPlan = body?.paymentPlan === "yearly" ? "yearly" : "monthly";
  const rawDays = Number(body?.durationDays);
  const durationDays =
    Number.isFinite(rawDays) && rawDays >= 1
      ? Math.min(3650, Math.trunc(rawDays))
      : paymentPlan === "yearly"
        ? 365
        : 30;

  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ error: "Valid name and email are required" }, 400);
  }
  if (password.length < 6) {
    return c.json({ error: "Password must be at least 6 characters" }, 400);
  }
  if (!district || !mandal) {
    return c.json({ error: "District and mandal are required" }, 400);
  }

  const emailTaken = await pool.query(
    `SELECT 1 FROM users WHERE LOWER(email) = $1 LIMIT 1`,
    [email]
  );
  if (emailTaken.rows.length > 0) {
    return c.json({ error: "Email already registered" }, 409);
  }

  if (accountType === "reporter") {
    const mandalTaken = await pool.query(
      `SELECT 1 FROM users
       WHERE district = $1 AND mandal = $2
         AND role = 'reporter'
         AND COALESCE(account_type, 'reporter') = 'reporter'
         AND approval_status IN ('pending', 'approved')
       LIMIT 1`,
      [district, mandal]
    );
    if (mandalTaken.rows.length > 0) {
      return c.json(
        { error: "This mandal already has an active/pending reporter" },
        409
      );
    }
  }

  const uid = randomUUID();
  const passwordHash = hashPassword(password);
  const designation = accountType === "poster_maker" ? "Poster Maker" : "News Reporter";

  const { rows } = await pool.query(
    `INSERT INTO users (
       uid, email, password_hash, name, designation, phone, photo_url,
       district, mandal, role, is_subscribed, subscription_expiry,
       aadhar_front_url, aadhar_back_url, payment_proof_url, payment_plan,
       approval_status, terms_accepted_at, terms_version, account_type, custom_brand_name
     )
     VALUES ($1, $2, $3, $4, $5, $6, '', $7, $8, 'reporter', TRUE, NOW() + make_interval(days => $9),
             '', '', 'admin_manual', $10, 'approved', NOW(), 'admin_manual', $11, $12)
     RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role,
               is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
               payment_proof_url, payment_plan, approval_status, created_at, terms_accepted_at, terms_version,
               account_type, custom_brand_name`,
    [
      uid,
      email,
      passwordHash,
      name,
      designation,
      phone,
      district,
      mandal,
      durationDays,
      paymentPlan,
      accountType,
      customBrandName,
    ]
  );

  if (accountType === "reporter") {
    await redisBumpVersion("ver:locations");
  }
  return c.json({ reporter: mapUserRow(rows[0], true) }, 201);
});

adminRoutes.patch("/admin/reporters/:uid/subscription", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const uid = c.req.param("uid");
  const body = await c.req.json<{
    action?: "extend" | "deactivate";
    plan?: "monthly" | "yearly" | "custom";
    days?: number;
  }>().catch(() => null);

  if (body?.action === "deactivate") {
    const { rows } = await pool.query(
      `UPDATE users
       SET is_subscribed = FALSE
       WHERE uid = $1 AND role = 'reporter'
       RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role,
                 is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
                 payment_proof_url, payment_plan, approval_status, created_at, terms_accepted_at, terms_version,
                 account_type, custom_brand_name`,
      [uid]
    );
    if (rows.length === 0) return c.json({ error: "Reporter not found" }, 404);
    await redisBumpVersion("ver:locations");
    return c.json({ reporter: mapUserRow(rows[0], true) });
  }

  const plan = body?.plan === "yearly" ? "yearly" : body?.plan === "custom" ? "custom" : "monthly";
  const rawDays = Number(body?.days);
  const days =
    plan === "yearly"
      ? 365
      : plan === "custom"
        ? Math.max(1, Math.min(3650, Math.trunc(Number.isFinite(rawDays) ? rawDays : 30)))
        : 30;
  const planLabel = plan === "yearly" || days >= 365 ? "yearly" : "monthly";

  const { rows } = await pool.query(
    `UPDATE users
     SET is_subscribed = TRUE,
         approval_status = CASE WHEN approval_status = 'pending' THEN 'approved' ELSE approval_status END,
         payment_plan = $2,
         payment_proof_url = COALESCE(NULLIF(payment_proof_url, ''), 'admin_manual'),
         subscription_expiry = GREATEST(COALESCE(subscription_expiry, NOW()), NOW()) + make_interval(days => $3)
     WHERE uid = $1 AND role = 'reporter'
     RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role,
               is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
               payment_proof_url, payment_plan, approval_status, created_at, terms_accepted_at, terms_version,
               account_type, custom_brand_name`,
    [uid, planLabel, days]
  );
  if (rows.length === 0) return c.json({ error: "Reporter not found" }, 404);
  await redisBumpVersion("ver:locations");
  return c.json({ reporter: mapUserRow(rows[0], true) });
});

adminRoutes.patch("/admin/reporters/:uid/photo", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const uid = c.req.param("uid");
  const body = await c.req.json<{ photoUrl?: string }>().catch(() => null);
  const photoUrl = (body?.photoUrl || "").trim();
  if (!photoUrl || (!photoUrl.startsWith("https://") && !photoUrl.startsWith("r2://"))) {
    return c.json({ error: "Valid photoUrl is required" }, 400);
  }

  const { rows } = await pool.query(
    `UPDATE users
     SET photo_url = $1
     WHERE uid = $2 AND role = 'reporter'
     RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role,
               is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
               payment_proof_url, payment_plan, approval_status, created_at, terms_accepted_at, terms_version,
               account_type, custom_brand_name`,
    [photoUrl, uid]
  );
  if (rows.length === 0) return c.json({ error: "Reporter not found" }, 404);
  await redisBumpVersion("ver:news");
  return c.json({ reporter: mapUserRow(rows[0], true) });
});

adminRoutes.patch("/admin/reporters/:uid", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const uid = c.req.param("uid");
  const body = await c.req
    .json<{
      name?: string;
      email?: string;
      phone?: string;
      designation?: string;
      district?: string;
      mandal?: string;
      accountType?: string;
      customBrandName?: string;
    }>()
    .catch(() => null);

  if (!body) return c.json({ error: "Invalid request body" }, 400);

  const name = sanitizeText(body.name || "", 120);
  const email = (body.email || "").trim().toLowerCase();
  const phone = (body.phone || "").replace(/\D/g, "").slice(-10);
  const designation = sanitizeText(body.designation || "News Reporter", 80);
  const district = sanitizeText(body.district || "", 80);
  const mandal = sanitizeText(body.mandal || "", 80);
  const accountType =
    body.accountType === "poster_maker" ? "poster_maker" : "public_reporter";
  const customBrandName =
    accountType === "poster_maker"
      ? sanitizeText(body.customBrandName || "", 80)
      : "";

  if (!name || !email || !email.includes("@") || phone.length < 10) {
    return c.json(
      { error: "Valid name, email, and 10-digit phone are required" },
      400
    );
  }

  const dup = await pool.query(
    `SELECT uid FROM users WHERE LOWER(email) = LOWER($1) AND uid <> $2 LIMIT 1`,
    [email, uid]
  );
  if (dup.rows.length > 0) {
    return c.json({ error: "Email already in use by another account" }, 409);
  }

  const { rows } = await pool.query(
    `UPDATE users
     SET name = $1,
         email = $2,
         phone = $3,
         designation = $4,
         district = $5,
         mandal = $6,
         account_type = $7,
         custom_brand_name = $8
     WHERE uid = $9 AND role = 'reporter'
     RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role,
               is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
               payment_proof_url, payment_plan, approval_status, created_at, terms_accepted_at, terms_version,
               account_type, custom_brand_name`,
    [
      name,
      email,
      phone,
      designation,
      district,
      mandal,
      accountType,
      customBrandName,
      uid,
    ]
  );
  if (rows.length === 0) return c.json({ error: "Reporter not found" }, 404);

  await pool.query(
    `UPDATE news_posts SET reporter_name = $1 WHERE reporter_uid = $2`,
    [name, uid]
  );
  await redisBumpVersion("ver:news");
  return c.json({ reporter: mapUserRow(rows[0], true) });
});

adminRoutes.put("/admin/app-version", async (c) => {
  if (!(await isAuthorizedCleanup(c.req.header("Authorization")))) {
    return c.json({ error: "Unauthorized" }, 403);
  }
  const body = await c.req.json<{
    version: string;
    buildNumber: number;
    apkUrl: string;
    forceUpdate?: boolean;
  }>();
  const version = sanitizeText(body.version || "1.0.0", 20);
  const buildNumber = Math.max(1, Math.trunc(Number(body.buildNumber) || 1));
  const apkUrl = (body.apkUrl || "").trim();
  if (!apkUrl.startsWith("https://")) {
    return c.json({ error: "Valid HTTPS apkUrl is required" }, 400);
  }
  const forceUpdate = body.forceUpdate ? "true" : "false";

  await pool.query(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('latest_app_version', $1, NOW()),
            ('latest_app_build', $2, NOW()),
            ('latest_apk_url', $3, NOW()),
            ('force_update', $4, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [version, String(buildNumber), apkUrl, forceUpdate]
  );
  await redisBumpVersion("ver:app");
  return c.json({
    version,
    buildNumber,
    apkUrl,
    forceUpdate: body.forceUpdate ?? false,
  });
});
