import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { z } from "zod";
import { pool } from "../config/db";
import { requireAdmin } from "../middleware/auth";
import { rateLimit } from "../middleware/security";
import {
  redisBumpVersion,
  redisGetJson,
  redisGetVersion,
  redisSetJson,
} from "../services/redis";
import { isSafeHttpImageUrl, sanitizeText } from "../utils/validation";

export const rentalsRoutes = new Hono();

export interface RentalCategory {
  id: string;
  name: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
}

export interface RentalRow {
  id: string;
  title: string;
  ownerName: string;
  phone: string;
  categoryName: string;
  mandal: string;
  villageArea: string;
  rentAmount: string;
  imageUrl: string;
  description: string;
  status: "PENDING" | "ACTIVE" | "PAUSED";
  expireAt: string | null;
  createdAt: string;
}

function mapCategory(r: Record<string, unknown>): RentalCategory {
  return {
    id: String(r.id || ""),
    name: String(r.name || ""),
    icon: String(r.icon || "🏠"),
    sortOrder: Number(r.sort_order) || 0,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at ? new Date(String(r.created_at)).toISOString() : undefined,
  };
}

function mapRental(r: Record<string, unknown>): RentalRow {
  const st = String(r.status || "PENDING").toUpperCase();
  const status = st === "ACTIVE" || st === "PAUSED" ? st : "PENDING";
  return {
    id: String(r.id || ""),
    title: String(r.title || ""),
    ownerName: String(r.owner_name || ""),
    phone: String(r.phone || ""),
    categoryName: String(r.category_name || ""),
    mandal: String(r.mandal || ""),
    villageArea: String(r.village_area || ""),
    rentAmount: String(r.rent_amount || ""),
    imageUrl: String(r.image_url || ""),
    description: String(r.description || ""),
    status,
    expireAt: r.expire_at ? new Date(String(r.expire_at)).toISOString() : null,
    createdAt: r.created_at ? new Date(String(r.created_at)).toISOString() : new Date().toISOString(),
  };
}

const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  icon: z.string().trim().max(12).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  isActive: z.boolean().optional(),
});

const postRentalSchema = z.object({
  title: z.string().trim().min(2, "టైటిల్ నమోదు చేయండి").max(100),
  ownerName: z.string().trim().max(80).optional(),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length >= 10 && v.length <= 12, "సరైన ఫోన్ నంబర్ నమోదు చేయండి"),
  categoryName: z.string().trim().min(2, "కేటగిరీ ఎంచుకోండి").max(60),
  mandal: z.string().trim().min(2, "మండలం ఎంచుకోండి").max(80),
  villageArea: z.string().trim().min(2, "ఊరు / ఏరియా నమోదు చేయండి").max(120),
  rentAmount: z.string().trim().max(60).optional(),
  imageUrl: z
    .string()
    .trim()
    .max(600)
    .refine((v) => !v || isSafeHttpImageUrl(v), "Invalid image URL")
    .optional(),
  description: z.string().trim().max(360).optional(),
});

const adminRentalSchema = postRentalSchema.extend({
  status: z.enum(["PENDING", "ACTIVE", "PAUSED"]).optional(),
  durationDays: z.number().int().min(1).max(3650).nullable().optional(),
  expireAt: z.string().trim().max(40).nullable().optional(),
});

function resolveExpiryDate(
  durationDays?: number | null,
  expireAtRaw?: string | null
): Date | null | "INVALID" {
  if (expireAtRaw) {
    const raw = expireAtRaw.length === 10 ? `${expireAtRaw}T23:59:59+05:30` : expireAtRaw;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return "INVALID";
    return d;
  }
  if (durationDays && durationDays > 0) {
    return new Date(Date.now() + durationDays * 86400000);
  }
  return null;
}

const COLS =
  "id, title, owner_name, phone, category_name, mandal, village_area, rent_amount, image_url, description, status, expire_at, created_at";

// === PUBLIC ENDPOINTS ===

rentalsRoutes.get("/rentals/categories", async (c) => {
  const v = await redisGetVersion("ver:rentals");
  const cacheKey = `rentals:cats:v${v}`;
  const cached = await redisGetJson<{ categories: RentalCategory[] }>(cacheKey);
  if (cached) return c.json(cached);

  const { rows } = await pool.query(
    `SELECT id, name, icon, sort_order, is_active, created_at
     FROM rental_categories
     WHERE is_active = TRUE
     ORDER BY sort_order ASC, name ASC`
  );
  const payload = { categories: rows.map(mapCategory) };
  await redisSetJson(cacheKey, payload, 120);
  c.header("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
  return c.json(payload);
});

rentalsRoutes.get("/rentals", async (c) => {
  const mandal = (c.req.query("mandal") || "All").trim();
  const category = (c.req.query("category") || "All").trim();

  const v = await redisGetVersion("ver:rentals");
  const cacheKey = `rentals:list:v${v}:${mandal}:${category}`;
  const cached = await redisGetJson<{ rentals: RentalRow[] }>(cacheKey);
  if (cached) return c.json(cached);

  const params: unknown[] = [];
  const clauses: string[] = [
    `status = 'ACTIVE'`,
    `(expire_at IS NULL OR expire_at > NOW())`,
  ];

  if (mandal && mandal !== "All") {
    params.push(mandal);
    clauses.push(`mandal = $${params.length}`);
  }
  if (category && category !== "All") {
    params.push(category);
    clauses.push(`category_name = $${params.length}`);
  }

  const { rows } = await pool.query(
    `SELECT ${COLS}
     FROM rentals
     WHERE ${clauses.join(" AND ")}
     ORDER BY created_at DESC
     LIMIT 200`,
    params
  );

  const payload = { rentals: rows.map(mapRental) };
  await redisSetJson(cacheKey, payload, 60);
  c.header("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
  return c.json(payload);
});

rentalsRoutes.post(
  "/rentals/post",
  rateLimit({ prefix: "rentpost", maxRequests: 8, windowSeconds: 60 }),
  async (c) => {
    const raw = await c.req.json().catch(() => null);
    const parsed = postRentalSchema.safeParse(raw);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Invalid rental details" },
        400
      );
    }
    const d = parsed.data;
    const id = `rnt_${randomUUID().slice(0, 12)}`;
    const phone = d.phone.length === 12 && d.phone.startsWith("91") ? d.phone.slice(2) : d.phone;

    await pool.query(
      `INSERT INTO rentals (id, title, owner_name, phone, category_name, mandal, village_area, rent_amount, image_url, description, status, expire_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'PENDING', NULL)`,
      [
        id,
        sanitizeText(d.title, 100),
        sanitizeText(d.ownerName || "", 80),
        phone,
        sanitizeText(d.categoryName, 60),
        sanitizeText(d.mandal, 80),
        sanitizeText(d.villageArea, 120),
        sanitizeText(d.rentAmount || "", 60),
        (d.imageUrl || "").trim(),
        sanitizeText(d.description || "", 360),
      ]
    );
    return c.json({ ok: true, id, status: "PENDING" }, 201);
  }
);

// === ADMIN ENDPOINTS ===

rentalsRoutes.get("/admin/rental-categories", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const { rows } = await pool.query(
    `SELECT id, name, icon, sort_order, is_active, created_at
     FROM rental_categories
     ORDER BY sort_order ASC, name ASC`
  );
  return c.json({ categories: rows.map(mapCategory) });
});

rentalsRoutes.post("/admin/rental-categories", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const raw = await c.req.json().catch(() => null);
  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || "Invalid category" }, 400);
  }
  const d = parsed.data;
  const id = `rcat_${randomUUID().slice(0, 8)}`;
  try {
    const { rows } = await pool.query(
      `INSERT INTO rental_categories (id, name, icon, sort_order, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, icon, sort_order, is_active, created_at`,
      [id, sanitizeText(d.name, 60), (d.icon || "🏠").trim() || "🏠", d.sortOrder ?? 50, d.isActive ?? true]
    );
    await redisBumpVersion("ver:rentals");
    return c.json({ category: mapCategory(rows[0]) }, 201);
  } catch {
    return c.json({ error: "Category already exists" }, 409);
  }
});

rentalsRoutes.patch("/admin/rental-categories/:id", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const id = c.req.param("id");
  const body: { isActive?: boolean; name?: string; icon?: string } =
    await c.req.json<{ isActive?: boolean; name?: string; icon?: string }>().catch(() => ({}));
  const { rows } = await pool.query(
    `UPDATE rental_categories
     SET is_active = COALESCE($1, is_active),
         name = COALESCE($2, name),
         icon = COALESCE($3, icon)
     WHERE id = $4
     RETURNING id, name, icon, sort_order, is_active, created_at`,
    [
      typeof body.isActive === "boolean" ? body.isActive : null,
      typeof body.name === "string" && body.name.trim() ? sanitizeText(body.name, 60) : null,
      typeof body.icon === "string" && body.icon.trim() ? body.icon.trim().slice(0, 12) : null,
      id,
    ]
  );
  if (rows.length === 0) return c.json({ error: "Category not found" }, 404);
  await redisBumpVersion("ver:rentals");
  return c.json({ category: mapCategory(rows[0]) });
});

rentalsRoutes.delete("/admin/rental-categories/:id", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const id = c.req.param("id");
  await pool.query(`DELETE FROM rental_categories WHERE id = $1`, [id]);
  await redisBumpVersion("ver:rentals");
  return c.json({ deleted: true });
});

rentalsRoutes.get("/admin/rentals", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const { rows } = await pool.query(
    `SELECT ${COLS}
     FROM rentals
     ORDER BY CASE status WHEN 'PENDING' THEN 0 WHEN 'ACTIVE' THEN 1 ELSE 2 END, created_at DESC`
  );
  return c.json({ rentals: rows.map(mapRental) });
});

rentalsRoutes.post("/admin/rentals", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const raw = await c.req.json().catch(() => null);
  const parsed = adminRentalSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || "Invalid rental data" }, 400);
  }
  const d = parsed.data;
  const expireAt = resolveExpiryDate(d.durationDays, d.expireAt);
  if (expireAt === "INVALID") return c.json({ error: "Invalid expiry date" }, 400);

  const id = `rnt_${randomUUID().slice(0, 12)}`;
  const phone = d.phone.length === 12 && d.phone.startsWith("91") ? d.phone.slice(2) : d.phone;
  const { rows } = await pool.query(
    `INSERT INTO rentals (id, title, owner_name, phone, category_name, mandal, village_area, rent_amount, image_url, description, status, expire_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING ${COLS}`,
    [
      id,
      sanitizeText(d.title, 100),
      sanitizeText(d.ownerName || "", 80),
      phone,
      sanitizeText(d.categoryName, 60),
      sanitizeText(d.mandal, 80),
      sanitizeText(d.villageArea, 120),
      sanitizeText(d.rentAmount || "", 60),
      (d.imageUrl || "").trim(),
      sanitizeText(d.description || "", 360),
      d.status || "ACTIVE",
      expireAt,
    ]
  );
  await redisBumpVersion("ver:rentals");
  return c.json({ rental: mapRental(rows[0]) }, 201);
});

rentalsRoutes.patch("/admin/rentals/:id", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const id = c.req.param("id");
  const body: {
    status?: "PENDING" | "ACTIVE" | "PAUSED";
    extendDays?: number;
    clearExpiry?: boolean;
    title?: string;
    ownerName?: string;
    phone?: string;
    categoryName?: string;
    mandal?: string;
    villageArea?: string;
    rentAmount?: string;
    imageUrl?: string;
    description?: string;
    durationDays?: number | null;
    expireAt?: string | null;
  } = await c.req.json().catch(() => ({}));

  let rows;
  if (body.clearExpiry) {
    const res = await pool.query(
      `UPDATE rentals SET expire_at = NULL, status = 'ACTIVE' WHERE id = $1
       RETURNING ${COLS}`,
      [id]
    );
    rows = res.rows;
  } else if (typeof body.extendDays === "number" && body.extendDays > 0) {
    const days = Math.min(3650, Math.floor(body.extendDays));
    const res = await pool.query(
      `UPDATE rentals
       SET expire_at = GREATEST(COALESCE(expire_at, NOW()), NOW()) + ($1 || ' days')::INTERVAL,
           status = 'ACTIVE'
       WHERE id = $2
       RETURNING ${COLS}`,
      [days, id]
    );
    rows = res.rows;
  } else if (
    body.title !== undefined ||
    body.ownerName !== undefined ||
    body.phone !== undefined ||
    body.categoryName !== undefined ||
    body.mandal !== undefined ||
    body.villageArea !== undefined ||
    body.rentAmount !== undefined ||
    body.imageUrl !== undefined ||
    body.description !== undefined ||
    body.durationDays !== undefined ||
    body.expireAt !== undefined
  ) {
    const parsed = adminRentalSchema.safeParse({
      title: body.title,
      ownerName: body.ownerName,
      phone: body.phone,
      categoryName: body.categoryName,
      mandal: body.mandal,
      villageArea: body.villageArea,
      rentAmount: body.rentAmount,
      imageUrl: body.imageUrl,
      description: body.description,
      status: body.status,
      durationDays: body.durationDays,
      expireAt: body.expireAt,
    });
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message || "Invalid rental data" }, 400);
    }
    const d = parsed.data;
    const expireAt =
      d.expireAt === null && d.durationDays === null
        ? null
        : resolveExpiryDate(d.durationDays, d.expireAt);
    if (expireAt === "INVALID") return c.json({ error: "Invalid expiry date" }, 400);
    const phone = d.phone.length === 12 && d.phone.startsWith("91") ? d.phone.slice(2) : d.phone;

    const res = await pool.query(
      `UPDATE rentals
       SET title = $1, owner_name = $2, phone = $3, category_name = $4,
           mandal = $5, village_area = $6, rent_amount = $7, image_url = $8,
           description = $9, status = COALESCE($10, status), expire_at = $11
       WHERE id = $12
       RETURNING ${COLS}`,
      [
        sanitizeText(d.title, 100),
        sanitizeText(d.ownerName || "", 80),
        phone,
        sanitizeText(d.categoryName, 60),
        sanitizeText(d.mandal, 80),
        sanitizeText(d.villageArea, 120),
        sanitizeText(d.rentAmount || "", 60),
        (d.imageUrl || "").trim(),
        sanitizeText(d.description || "", 360),
        d.status || null,
        expireAt,
        id,
      ]
    );
    rows = res.rows;
  } else {
    const nextStatus =
      body.status === "ACTIVE" || body.status === "PAUSED" || body.status === "PENDING"
        ? body.status
        : "PAUSED";
    const res = await pool.query(
      `UPDATE rentals SET status = $1 WHERE id = $2
       RETURNING ${COLS}`,
      [nextStatus, id]
    );
    rows = res.rows;
  }

  if (rows.length === 0) return c.json({ error: "Rental not found" }, 404);
  await redisBumpVersion("ver:rentals");
  return c.json({ rental: mapRental(rows[0]) });
});

rentalsRoutes.delete("/admin/rentals/:id", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const id = c.req.param("id");
  await pool.query(`DELETE FROM rentals WHERE id = $1`, [id]);
  await redisBumpVersion("ver:rentals");
  return c.json({ deleted: true });
});
