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

export const servicesRoutes = new Hono();

export interface ServiceCategory {
  id: string;
  name: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: string;
}

export interface TechnicianRow {
  id: string;
  name: string;
  phone: string;
  categoryName: string;
  mandal: string;
  villageArea: string;
  experience: string;
  imageUrl: string;
  notes: string;
  status: "PENDING" | "ACTIVE" | "PAUSED";
  expireAt: string | null;
  createdAt: string;
}

function mapCategory(r: Record<string, unknown>): ServiceCategory {
  return {
    id: String(r.id || ""),
    name: String(r.name || ""),
    icon: String(r.icon || "🛠️"),
    sortOrder: Number(r.sort_order) || 0,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at ? new Date(String(r.created_at)).toISOString() : undefined,
  };
}

function mapTechnician(r: Record<string, unknown>): TechnicianRow {
  const st = String(r.status || "PENDING").toUpperCase();
  const status = st === "ACTIVE" || st === "PAUSED" ? st : "PENDING";
  return {
    id: String(r.id || ""),
    name: String(r.name || ""),
    phone: String(r.phone || ""),
    categoryName: String(r.category_name || ""),
    mandal: String(r.mandal || ""),
    villageArea: String(r.village_area || ""),
    experience: String(r.experience || ""),
    imageUrl: String(r.image_url || ""),
    notes: String(r.notes || ""),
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

const joinTechnicianSchema = z.object({
  name: z.string().trim().min(2, "పేరు నమోదు చేయండి").max(80),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length >= 10 && v.length <= 12, "సరైన ఫోన్ నంబర్ నమోదు చేయండి"),
  categoryName: z.string().trim().min(2, "కేటగిరీ ఎంచుకోండి").max(60),
  mandal: z.string().trim().min(2, "మండలం ఎంచుకోండి").max(80),
  villageArea: z.string().trim().min(2, "ఊరు / ఏరియా నమోదు చేయండి").max(120),
  experience: z.string().trim().max(40).optional(),
  imageUrl: z
    .string()
    .trim()
    .max(600)
    .refine((v) => !v || isSafeHttpImageUrl(v), "Invalid image URL")
    .optional(),
  notes: z.string().trim().max(240).optional(),
});

const adminTechnicianSchema = joinTechnicianSchema.extend({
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

// === PUBLIC ENDPOINTS ===

servicesRoutes.get("/services/categories", async (c) => {
  const v = await redisGetVersion("ver:services");
  const cacheKey = `services:cats:v${v}`;
  const cached = await redisGetJson<{ categories: ServiceCategory[] }>(cacheKey);
  if (cached) return c.json(cached);

  const { rows } = await pool.query(
    `SELECT id, name, icon, sort_order, is_active, created_at
     FROM service_categories
     WHERE is_active = TRUE
     ORDER BY sort_order ASC, name ASC`
  );
  const payload = { categories: rows.map(mapCategory) };
  await redisSetJson(cacheKey, payload, 120);
  c.header("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
  return c.json(payload);
});

servicesRoutes.get("/services/technicians", async (c) => {
  const mandal = (c.req.query("mandal") || "All").trim();
  const category = (c.req.query("category") || "All").trim();

  const v = await redisGetVersion("ver:services");
  const cacheKey = `services:techs:v${v}:${mandal}:${category}`;
  const cached = await redisGetJson<{ technicians: TechnicianRow[] }>(cacheKey);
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
    `SELECT id, name, phone, category_name, mandal, village_area, experience, image_url, notes, status, expire_at, created_at
     FROM technicians
     WHERE ${clauses.join(" AND ")}
     ORDER BY created_at DESC
     LIMIT 200`,
    params
  );

  const payload = { technicians: rows.map(mapTechnician) };
  await redisSetJson(cacheKey, payload, 60);
  c.header("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
  return c.json(payload);
});

servicesRoutes.post(
  "/services/join",
  rateLimit({ prefix: "svcjoin", maxRequests: 8, windowSeconds: 60 }),
  async (c) => {
    const raw = await c.req.json().catch(() => null);
    const parsed = joinTechnicianSchema.safeParse(raw);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Invalid technician details" },
        400
      );
    }
    const d = parsed.data;
    const id = `tech_${randomUUID().slice(0, 12)}`;
    const phone = d.phone.length === 12 && d.phone.startsWith("91") ? d.phone.slice(2) : d.phone;

    await pool.query(
      `INSERT INTO technicians (id, name, phone, category_name, mandal, village_area, experience, image_url, notes, status, expire_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'PENDING', NULL)`,
      [
        id,
        sanitizeText(d.name, 80),
        phone,
        sanitizeText(d.categoryName, 60),
        sanitizeText(d.mandal, 80),
        sanitizeText(d.villageArea, 120),
        sanitizeText(d.experience || "", 40),
        (d.imageUrl || "").trim(),
        sanitizeText(d.notes || "", 240),
      ]
    );
    return c.json({ ok: true, id, status: "PENDING" }, 201);
  }
);

// === ADMIN ENDPOINTS ===

servicesRoutes.get("/admin/service-categories", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const { rows } = await pool.query(
    `SELECT id, name, icon, sort_order, is_active, created_at
     FROM service_categories
     ORDER BY sort_order ASC, name ASC`
  );
  return c.json({ categories: rows.map(mapCategory) });
});

servicesRoutes.post("/admin/service-categories", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const raw = await c.req.json().catch(() => null);
  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || "Invalid category" }, 400);
  }
  const d = parsed.data;
  const id = `cat_${randomUUID().slice(0, 8)}`;
  try {
    const { rows } = await pool.query(
      `INSERT INTO service_categories (id, name, icon, sort_order, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, icon, sort_order, is_active, created_at`,
      [id, sanitizeText(d.name, 60), (d.icon || "🛠️").trim() || "🛠️", d.sortOrder ?? 50, d.isActive ?? true]
    );
    await redisBumpVersion("ver:services");
    return c.json({ category: mapCategory(rows[0]) }, 201);
  } catch {
    return c.json({ error: "Category already exists" }, 409);
  }
});

servicesRoutes.patch("/admin/service-categories/:id", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const id = c.req.param("id");
  const body: { isActive?: boolean; name?: string; icon?: string } =
    await c.req.json<{ isActive?: boolean; name?: string; icon?: string }>().catch(() => ({}));
  const { rows } = await pool.query(
    `UPDATE service_categories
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
  await redisBumpVersion("ver:services");
  return c.json({ category: mapCategory(rows[0]) });
});

servicesRoutes.delete("/admin/service-categories/:id", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const id = c.req.param("id");
  await pool.query(`DELETE FROM service_categories WHERE id = $1`, [id]);
  await redisBumpVersion("ver:services");
  return c.json({ deleted: true });
});

servicesRoutes.get("/admin/technicians", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const { rows } = await pool.query(
    `SELECT id, name, phone, category_name, mandal, village_area, experience, image_url, notes, status, expire_at, created_at
     FROM technicians
     ORDER BY CASE status WHEN 'PENDING' THEN 0 WHEN 'ACTIVE' THEN 1 ELSE 2 END, created_at DESC`
  );
  return c.json({ technicians: rows.map(mapTechnician) });
});

servicesRoutes.post("/admin/technicians", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const raw = await c.req.json().catch(() => null);
  const parsed = adminTechnicianSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || "Invalid technician data" }, 400);
  }
  const d = parsed.data;
  const expireAt = resolveExpiryDate(d.durationDays, d.expireAt);
  if (expireAt === "INVALID") return c.json({ error: "Invalid expiry date" }, 400);

  const id = `tech_${randomUUID().slice(0, 12)}`;
  const phone = d.phone.length === 12 && d.phone.startsWith("91") ? d.phone.slice(2) : d.phone;
  const { rows } = await pool.query(
    `INSERT INTO technicians (id, name, phone, category_name, mandal, village_area, experience, image_url, notes, status, expire_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id, name, phone, category_name, mandal, village_area, experience, image_url, notes, status, expire_at, created_at`,
    [
      id,
      sanitizeText(d.name, 80),
      phone,
      sanitizeText(d.categoryName, 60),
      sanitizeText(d.mandal, 80),
      sanitizeText(d.villageArea, 120),
      sanitizeText(d.experience || "", 40),
      (d.imageUrl || "").trim(),
      sanitizeText(d.notes || "", 240),
      d.status || "ACTIVE",
      expireAt,
    ]
  );
  await redisBumpVersion("ver:services");
  return c.json({ technician: mapTechnician(rows[0]) }, 201);
});

servicesRoutes.patch("/admin/technicians/:id", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const id = c.req.param("id");
  const body: {
    status?: "PENDING" | "ACTIVE" | "PAUSED";
    extendDays?: number;
    clearExpiry?: boolean;
    name?: string;
    phone?: string;
    categoryName?: string;
    mandal?: string;
    villageArea?: string;
    experience?: string;
    imageUrl?: string;
    notes?: string;
    durationDays?: number | null;
    expireAt?: string | null;
  } = await c.req.json().catch(() => ({}));

  let rows;
  if (body.clearExpiry) {
    const res = await pool.query(
      `UPDATE technicians SET expire_at = NULL, status = 'ACTIVE' WHERE id = $1
       RETURNING id, name, phone, category_name, mandal, village_area, experience, image_url, notes, status, expire_at, created_at`,
      [id]
    );
    rows = res.rows;
  } else if (typeof body.extendDays === "number" && body.extendDays > 0) {
    const days = Math.min(3650, Math.floor(body.extendDays));
    const res = await pool.query(
      `UPDATE technicians
       SET expire_at = GREATEST(COALESCE(expire_at, NOW()), NOW()) + ($1 || ' days')::INTERVAL,
           status = 'ACTIVE'
       WHERE id = $2
       RETURNING id, name, phone, category_name, mandal, village_area, experience, image_url, notes, status, expire_at, created_at`,
      [days, id]
    );
    rows = res.rows;
  } else if (
    body.name !== undefined ||
    body.phone !== undefined ||
    body.categoryName !== undefined ||
    body.mandal !== undefined ||
    body.villageArea !== undefined ||
    body.experience !== undefined ||
    body.imageUrl !== undefined ||
    body.notes !== undefined ||
    body.durationDays !== undefined ||
    body.expireAt !== undefined
  ) {
    const parsed = adminTechnicianSchema.safeParse({
      name: body.name,
      phone: body.phone,
      categoryName: body.categoryName,
      mandal: body.mandal,
      villageArea: body.villageArea,
      experience: body.experience,
      imageUrl: body.imageUrl,
      notes: body.notes,
      status: body.status,
      durationDays: body.durationDays,
      expireAt: body.expireAt,
    });
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message || "Invalid technician data" }, 400);
    }
    const d = parsed.data;
    const expireAt =
      d.expireAt === null && d.durationDays === null
        ? null
        : resolveExpiryDate(d.durationDays, d.expireAt);
    if (expireAt === "INVALID") return c.json({ error: "Invalid expiry date" }, 400);
    const phone = d.phone.length === 12 && d.phone.startsWith("91") ? d.phone.slice(2) : d.phone;

    const res = await pool.query(
      `UPDATE technicians
       SET name = $1, phone = $2, category_name = $3, mandal = $4,
           village_area = $5, experience = $6, image_url = $7, notes = $8,
           status = COALESCE($9, status),
           expire_at = $10
       WHERE id = $11
       RETURNING id, name, phone, category_name, mandal, village_area, experience, image_url, notes, status, expire_at, created_at`,
      [
        sanitizeText(d.name, 80),
        phone,
        sanitizeText(d.categoryName, 60),
        sanitizeText(d.mandal, 80),
        sanitizeText(d.villageArea, 120),
        sanitizeText(d.experience || "", 40),
        (d.imageUrl || "").trim(),
        sanitizeText(d.notes || "", 240),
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
      `UPDATE technicians SET status = $1 WHERE id = $2
       RETURNING id, name, phone, category_name, mandal, village_area, experience, image_url, notes, status, expire_at, created_at`,
      [nextStatus, id]
    );
    rows = res.rows;
  }

  if (rows.length === 0) return c.json({ error: "Technician not found" }, 404);
  await redisBumpVersion("ver:services");
  return c.json({ technician: mapTechnician(rows[0]) });
});

servicesRoutes.delete("/admin/technicians/:id", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization"));
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const id = c.req.param("id");
  await pool.query(`DELETE FROM technicians WHERE id = $1`, [id]);
  await redisBumpVersion("ver:services");
  return c.json({ deleted: true });
});
