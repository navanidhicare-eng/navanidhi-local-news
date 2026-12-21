import { pool } from "@/server/config/db";
import { redisGetJson, redisGetVersion, redisSetJson } from "@/server/services/redis";
import { mapAdRow, mapNewsRow } from "@/server/utils/mappers";
import type { WebAd, WebNewsPost } from "@/components/NewsFeedClient";

export async function getInitialFeedData() {
  const [vNews, vAds, vLoc] = await Promise.all([
    redisGetVersion("ver:news"),
    redisGetVersion("ver:ads"),
    redisGetVersion("ver:locations"),
  ]);
  const cacheKey = `ssr:home:${vNews}:${vAds}:${vLoc}`;
  const cached = await redisGetJson<{
    posts: WebNewsPost[];
    nextCursor: string | null;
    hasMore: boolean;
    ads: WebAd[];
    mandals: string[];
  }>(cacheKey);
  if (cached) return cached;

  const [newsRes, adsRes, locRes] = await Promise.all([
    pool.query(
      `SELECT np.post_id, np.reporter_uid, np.headline, np.sub_heading, np.body_text, np.image_url, np.district, np.mandal,
              np.reporter_name, np.reporter_phone, u.photo_url AS reporter_photo_url, np.template, np.brand_name, np.is_public_feed,
              np.views_count, np.created_at, np.expire_at
       FROM news_posts np
       LEFT JOIN users u ON u.uid = np.reporter_uid
       WHERE np.expire_at > NOW() AND COALESCE(np.is_public_feed, TRUE) = TRUE
       ORDER BY np.created_at DESC, np.post_id DESC
       LIMIT 11`
    ),
    pool.query(
      `SELECT ad_id, image_url, title, click_url, target_mandal, ad_type, show_after_news, extra_images, is_active, created_at
       FROM ads WHERE is_active = TRUE
       ORDER BY show_after_news ASC, created_at DESC`
    ),
    pool.query(`SELECT DISTINCT mandal FROM locations ORDER BY mandal ASC`),
  ]);

  const hasMore = newsRes.rows.length > 10;
  const slice = hasMore ? newsRes.rows.slice(0, 10) : newsRes.rows;
  const last = slice.length > 0 ? slice[slice.length - 1] : null;
  const nextCursor =
    hasMore && last
      ? `${new Date(last.created_at as string).toISOString()}|${last.post_id}`
      : null;

  const payload = {
    posts: slice.map((r) => ({
      ...mapNewsRow(r),
      createdAt: new Date(r.created_at as string).toISOString(),
    })) as unknown as WebNewsPost[],
    nextCursor,
    hasMore,
    ads: adsRes.rows.map(mapAdRow) as unknown as WebAd[],
    mandals: locRes.rows.map((r) => String(r.mandal)),
  };
  await redisSetJson(cacheKey, payload, 60);
  return payload;
}

export async function getPostById(postId: string): Promise<WebNewsPost | null> {
  const vNews = await redisGetVersion("ver:news");
  const cacheKey = `ssr:post:v${vNews}:${postId}`;
  const cached = await redisGetJson<WebNewsPost>(cacheKey);
  if (cached) return cached;

  const { rows } = await pool.query(
    `SELECT np.post_id, np.reporter_uid, np.headline, np.sub_heading, np.body_text, np.image_url, np.district, np.mandal,
            np.reporter_name, np.reporter_phone, u.photo_url AS reporter_photo_url, np.template, np.brand_name, np.is_public_feed,
            np.views_count, np.created_at, np.expire_at
     FROM news_posts np
     LEFT JOIN users u ON u.uid = np.reporter_uid
     WHERE np.post_id = $1 AND np.expire_at > NOW()
     LIMIT 1`,
    [postId]
  );
  if (rows.length === 0) return null;
  const r = rows[0];
  const post = {
    ...mapNewsRow(r),
    createdAt: new Date(r.created_at as string).toISOString(),
  } as unknown as WebNewsPost;
  await redisSetJson(cacheKey, post, 120);
  return post;
}
