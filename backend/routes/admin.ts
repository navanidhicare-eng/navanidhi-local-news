import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { pool } from "../config/db";
import { requireAdmin } from "../middleware/auth";
import { deletePublicR2Url } from "../services/r2";
import { redisBumpVersion } from "../services/redis";
import { mapAdRow, mapUserRow } from "../utils/mappers";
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
  return rows.length;
}

adminRoutes.post("/admin/cleanup-expired", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);
  const deleted = await cleanupExpiredNewsMedia();
  return c.json({ deleted });
});

adminRoutes.get("/admin/ads", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const { rows } = await pool.query(
    `SELECT ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, is_active, created_at
     FROM ads ORDER BY created_at DESC`
  );
  return c.json({ ads: rows.map(mapAdRow) });
});

adminRoutes.post("/admin/ads", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const body = await c.req.json<{
    imageUrl: string;
    title?: string;
    clickUrl?: string;
    targetMandal?: string;
    adType?: string;
    showAfterNews?: number;
    extraImages?: string[];
    isActive?: boolean;
  }>();

  if (!body.imageUrl) {
    return c.json({ error: "Banner image file or image URL is required" }, 400);
  }

  const adId = randomUUID();
  const adType = ["standard", "slider", "fullpage", "detail"].includes(body.adType || "")
    ? body.adType!
    : "standard";
  const showAfterNews = Math.max(1, Number(body.showAfterNews) || 4);
  const extraImages = Array.isArray(body.extraImages)
    ? body.extraImages.filter((u) => typeof u === "string" && u.trim().length > 0).slice(0, 3)
    : [];

  const { rows } = await pool.query(
    `INSERT INTO ads (ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
     RETURNING ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, is_active, created_at`,
    [
      adId,
      body.imageUrl.trim(),
      (body.title || "").trim(),
      (body.clickUrl || "").trim(),
      body.targetMandal || "All",
      adType,
      showAfterNews,
      JSON.stringify(extraImages),
      body.isActive ?? true,
    ]
  );
  await redisBumpVersion("ver:ads");
  return c.json({ ad: mapAdRow(rows[0]) }, 201);
});

adminRoutes.patch("/admin/ads/:adId", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const adId = c.req.param("adId");
  const body = await c.req.json<{ isActive: boolean }>();
  const { rows } = await pool.query(
    `UPDATE ads SET is_active = $1 WHERE ad_id = $2
     RETURNING ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, is_active, created_at`,
    [Boolean(body.isActive), adId]
  );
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

adminRoutes.get("/admin/stats", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);
  await flushPendingViews().catch(() => 0);

  const [reportersRes, subsRes, newsRes, adsRes, locRes, recentReporters] =
    await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS count FROM users WHERE role = 'reporter'`),
      pool.query(`SELECT COUNT(*)::int AS count FROM users WHERE is_subscribed = TRUE`),
      pool.query(`SELECT COUNT(*)::int AS count FROM news_posts WHERE expire_at > NOW()`),
      pool.query(`SELECT COUNT(*)::int AS count FROM ads WHERE is_active = TRUE`),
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
  return c.json({ reporter: rows[0] });
});
