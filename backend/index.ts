import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { Pool } from "pg";
import { parseEnv } from "@neon/env";
import { attachDatabasePool } from "@neon/functions";
import config from "../neon";

const env = parseEnv(config);
const pool = new Pool({ connectionString: env.postgres.databaseUrl, max: 5 });
attachDatabasePool(pool);

const jwtSecret = process.env.JWT_SECRET ||
  createHmac("sha256", env.postgres.databaseUrl).update("telugu-news-jwt").digest("hex");

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return timingSafeEqual(derived, storedBuf);
}

function signToken(payload: { uid: string; role: string }): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30 })
  ).toString("base64url");
  const sig = createHmac("sha256", jwtSecret).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}

function verifyToken(token: string): { uid: string; role: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = createHmac("sha256", jwtSecret).update(`${header}.${body}`).digest("base64url");
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      uid: string;
      role: string;
      exp: number;
    };
    if (data.exp < Math.floor(Date.now() / 1000)) return null;
    return { uid: data.uid, role: data.role };
  } catch {
    return null;
  }
}

function mapUserRow(row: Record<string, unknown>) {
  return {
    uid: row.uid,
    email: row.email,
    name: row.name,
    designation: row.designation,
    phone: row.phone,
    photoUrl: row.photo_url,
    district: row.district,
    mandal: row.mandal,
    role: row.role,
    isSubscribed: row.is_subscribed,
    subscriptionExpiry: row.subscription_expiry,
  };
}

function mapNewsRow(row: Record<string, unknown>) {
  return {
    postId: row.post_id,
    headline: row.headline,
    bodyText: row.body_text,
    imageUrl: row.image_url,
    district: row.district,
    mandal: row.mandal,
    reporterName: row.reporter_name,
    reporterPhone: row.reporter_phone,
    createdAt: row.created_at,
    expireAt: row.expire_at,
  };
}

function mapAdRow(row: Record<string, unknown>) {
  return {
    adId: row.ad_id,
    imageUrl: row.image_url,
    title: row.title,
    clickUrl: row.click_url,
    targetMandal: row.target_mandal,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

const app = new Hono();
app.use("*", cors({ origin: "*" }));

app.get("/health", (c) => c.json({ ok: true }));

// Auth: Register (always creates role = 'reporter')
app.post("/auth/register", async (c) => {
  const body = await c.req.json<{
    email: string;
    password: string;
    name: string;
    designation?: string;
    phone?: string;
    district: string;
    mandal: string;
  }>();

  if (!body.email || !body.password || !body.name) {
    return c.json({ error: "Email, password, and name are required" }, 400);
  }

  const uid = randomUUID();
  const passwordHash = hashPassword(body.password);

  try {
    const { rows } = await pool.query(
      `INSERT INTO users (uid, email, password_hash, name, designation, phone, district, mandal, role)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'reporter')
       RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role, is_subscribed, subscription_expiry`,
      [
        uid,
        body.email.trim().toLowerCase(),
        passwordHash,
        body.name.trim(),
        (body.designation || "News Reporter").trim(),
        (body.phone || "").trim(),
        body.district,
        body.mandal,
      ]
    );
    const user = mapUserRow(rows[0]);
    const token = signToken({ uid: String(user.uid), role: String(user.role) });
    return c.json({ token, user }, 201);
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr.code === "23505") {
      return c.json({ error: "Email already registered" }, 409);
    }
    throw err;
  }
});

// Auth: Login
app.post("/auth/login", async (c) => {
  const body = await c.req.json<{ email: string; password: string }>();
  const { rows } = await pool.query(
    `SELECT uid, email, password_hash, name, designation, phone, photo_url, district, mandal, role, is_subscribed, subscription_expiry
     FROM users WHERE email = $1 LIMIT 1`,
    [(body.email || "").trim().toLowerCase()]
  );

  if (rows.length === 0 || !verifyPassword(body.password || "", rows[0].password_hash)) {
    return c.json({ error: "Invalid email or password" }, 401);
  }

  const user = mapUserRow(rows[0]);
  const token = signToken({ uid: String(user.uid), role: String(user.role) });
  return c.json({ token, user });
});

// Auth: Current User
app.get("/auth/me", async (c) => {
  const authHeader = c.req.header("Authorization") || "";
  const claims = verifyToken(authHeader.replace(/^Bearer\s+/i, ""));
  if (!claims) return c.json({ error: "Unauthorized" }, 401);

  const { rows } = await pool.query(
    `SELECT uid, email, name, designation, phone, photo_url, district, mandal, role, is_subscribed, subscription_expiry
     FROM users WHERE uid = $1 LIMIT 1`,
    [claims.uid]
  );
  if (rows.length === 0) return c.json({ error: "User not found" }, 404);
  return c.json({ user: mapUserRow(rows[0]) });
});

// Auth: Update Profile
app.put("/auth/profile", async (c) => {
  const authHeader = c.req.header("Authorization") || "";
  const claims = verifyToken(authHeader.replace(/^Bearer\s+/i, ""));
  if (!claims) return c.json({ error: "Unauthorized" }, 401);

  const body = await c.req.json<{
    name: string;
    designation: string;
    phone: string;
    district: string;
    mandal: string;
    photoUrl?: string;
  }>();

  const { rows } = await pool.query(
    `UPDATE users
     SET name = $1, designation = $2, phone = $3, district = $4, mandal = $5,
         photo_url = COALESCE($6, photo_url)
     WHERE uid = $7
     RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role, is_subscribed, subscription_expiry`,
    [
      body.name.trim(),
      body.designation.trim(),
      body.phone.trim(),
      body.district,
      body.mandal,
      body.photoUrl ?? null,
      claims.uid,
    ]
  );
  if (rows.length === 0) return c.json({ error: "User not found" }, 404);
  return c.json({ user: mapUserRow(rows[0]) });
});

// Auth: Activate Subscription (Monthly or Yearly)
app.post("/auth/subscription", async (c) => {
  const authHeader = c.req.header("Authorization") || "";
  const claims = verifyToken(authHeader.replace(/^Bearer\s+/i, ""));
  if (!claims) return c.json({ error: "Unauthorized" }, 401);

  const body = await c.req.json<{ isYearly: boolean }>();
  const days = body.isYearly ? 365 : 30;

  const { rows } = await pool.query(
    `UPDATE users
     SET is_subscribed = TRUE,
         subscription_expiry = NOW() + ($1 || ' days')::INTERVAL
     WHERE uid = $2
     RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role, is_subscribed, subscription_expiry`,
    [String(days), claims.uid]
  );
  if (rows.length === 0) return c.json({ error: "User not found" }, 404);
  return c.json({ user: mapUserRow(rows[0]) });
});

// Public News Feed (15-day active filter, optional mandal filter)
app.get("/news", async (c) => {
  const mandal = c.req.query("mandal") || "All";
  const params: unknown[] = [];
  let whereClause = "WHERE expire_at > NOW()";
  if (mandal !== "All") {
    params.push(mandal);
    whereClause += ` AND mandal = $1`;
  }

  const { rows } = await pool.query(
    `SELECT post_id, headline, body_text, image_url, district, mandal, reporter_name, reporter_phone, created_at, expire_at
     FROM news_posts ${whereClause}
     ORDER BY created_at DESC LIMIT 100`,
    params
  );
  return c.json({ posts: rows.map(mapNewsRow) });
});

// Publish News Post (authenticated)
app.post("/news", async (c) => {
  const authHeader = c.req.header("Authorization") || "";
  const claims = verifyToken(authHeader.replace(/^Bearer\s+/i, ""));
  if (!claims) return c.json({ error: "Unauthorized" }, 401);

  const body = await c.req.json<{
    headline: string;
    bodyText?: string;
    imageUrl?: string;
    district: string;
    mandal: string;
    reporterName: string;
    reporterPhone?: string;
  }>();

  if (!body.headline) return c.json({ error: "Headline required" }, 400);

  const postId = randomUUID();
  const { rows } = await pool.query(
    `INSERT INTO news_posts (post_id, headline, body_text, image_url, district, mandal, reporter_uid, reporter_name, reporter_phone)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING post_id, headline, body_text, image_url, district, mandal, reporter_name, reporter_phone, created_at, expire_at`,
    [
      postId,
      body.headline.trim(),
      (body.bodyText || "").trim(),
      body.imageUrl || "",
      body.district,
      body.mandal,
      claims.uid,
      body.reporterName.trim(),
      (body.reporterPhone || "").trim(),
    ]
  );
  return c.json({ post: mapNewsRow(rows[0]) }, 201);
});

// Public Active Ads (for Home Feed & Shared View)
app.get("/ads", async (c) => {
  const mandal = c.req.query("mandal") || "All";
  const { rows } = mandal === "All"
    ? await pool.query(
        `SELECT ad_id, image_url, title, click_url, target_mandal, is_active, created_at
         FROM ads WHERE is_active = TRUE ORDER BY created_at DESC`
      )
    : await pool.query(
        `SELECT ad_id, image_url, title, click_url, target_mandal, is_active, created_at
         FROM ads WHERE is_active = TRUE AND target_mandal IN ('All', $1)
         ORDER BY created_at DESC`,
        [mandal]
      );
  return c.json({ ads: rows.map(mapAdRow) });
});

// Admin-Only Ads Management
async function requireAdmin(authHeader: string): Promise<string | null> {
  const claims = verifyToken(authHeader.replace(/^Bearer\s+/i, ""));
  if (!claims) return null;
  const { rows } = await pool.query(`SELECT role FROM users WHERE uid = $1 LIMIT 1`, [claims.uid]);
  if (rows.length === 0 || rows[0].role !== "admin") return null;
  return claims.uid;
}

app.get("/admin/ads", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization") || "");
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const { rows } = await pool.query(
    `SELECT ad_id, image_url, title, click_url, target_mandal, is_active, created_at
     FROM ads ORDER BY created_at DESC`
  );
  return c.json({ ads: rows.map(mapAdRow) });
});

app.post("/admin/ads", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization") || "");
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const body = await c.req.json<{
    imageUrl: string;
    title?: string;
    clickUrl: string;
    targetMandal?: string;
    isActive?: boolean;
  }>();

  if (!body.imageUrl || !body.clickUrl) {
    return c.json({ error: "imageUrl and clickUrl are required" }, 400);
  }

  const adId = randomUUID();
  const { rows } = await pool.query(
    `INSERT INTO ads (ad_id, image_url, title, click_url, target_mandal, is_active)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ad_id, image_url, title, click_url, target_mandal, is_active, created_at`,
    [
      adId,
      body.imageUrl,
      (body.title || "").trim(),
      body.clickUrl.trim(),
      body.targetMandal || "All",
      body.isActive ?? true,
    ]
  );
  return c.json({ ad: mapAdRow(rows[0]) }, 201);
});

app.patch("/admin/ads/:adId", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization") || "");
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const adId = c.req.param("adId");
  const body = await c.req.json<{ isActive: boolean }>();
  const { rows } = await pool.query(
    `UPDATE ads SET is_active = $1 WHERE ad_id = $2
     RETURNING ad_id, image_url, title, click_url, target_mandal, is_active, created_at`,
    [Boolean(body.isActive), adId]
  );
  if (rows.length === 0) return c.json({ error: "Ad not found" }, 404);
  return c.json({ ad: mapAdRow(rows[0]) });
});

app.delete("/admin/ads/:adId", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization") || "");
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const adId = c.req.param("adId");
  await pool.query(`DELETE FROM ads WHERE ad_id = $1`, [adId]);
  return c.json({ deleted: true });
});

// Public Districts & Mandals (managed by Admin)
app.get("/locations", async (c) => {
  const { rows } = await pool.query(
    `SELECT id, district, mandal, created_at FROM locations ORDER BY district ASC, mandal ASC`
  );
  return c.json({
    locations: rows.map((r) => ({
      id: r.id,
      district: r.district,
      mandal: r.mandal,
    })),
  });
});

// Admin-Only: Add District & Mandal
app.post("/admin/locations", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization") || "");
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
    return c.json({ location: rows[0] }, 201);
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr.code === "23505") {
      return c.json({ error: "This district & mandal already exists" }, 409);
    }
    throw err;
  }
});

// Admin-Only: Delete District & Mandal
app.delete("/admin/locations/:id", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization") || "");
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

  const id = c.req.param("id");
  await pool.query(`DELETE FROM locations WHERE id = $1`, [id]);
  return c.json({ deleted: true });
});

// Admin-Only Dashboard Stats
app.get("/admin/stats", async (c) => {
  const adminUid = await requireAdmin(c.req.header("Authorization") || "");
  if (!adminUid) return c.json({ error: "Admin access required" }, 403);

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

// Dedicated Web Admin Login & Dashboard (/admin)
app.get("/admin", (c) => {
  const html = `<!DOCTYPE html>
<html lang="te">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Telugu News - Admin Web Panel</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; background: #0e1726; color: #f8fafc; min-height: 100vh; }
    .layout { display: flex; min-height: 100vh; }
    .sidebar { width: 250px; background: #0b1220; border-right: 1px solid #26354d; display: flex; flex-direction: column; padding: 18px 14px; flex-shrink: 0; }
    .brand { font-size: 18px; font-weight: 800; color: #fff; padding: 8px 10px 18px; border-bottom: 1px solid #26354d; margin-bottom: 14px; }
    .brand span { display: block; font-size: 11px; color: #facc15; font-weight: 600; margin-top: 2px; }
    .nav-btn { width: 100%; text-align: left; background: transparent; color: #cbd5e1; border: none; padding: 11px 12px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; margin: 3px 0; }
    .nav-btn:hover { background: #162032; color: #fff; }
    .nav-btn.active { background: #b91c1c; color: #fff; }
    .sidebar-footer { margin-top: auto; padding-top: 12px; border-top: 1px solid #26354d; }
    .main { flex: 1; padding: 24px; max-width: 1000px; }
    .card { background: #162032; border: 1px solid #26354d; border-radius: 12px; padding: 20px; margin-bottom: 20px; }
    h2 { margin-top: 0; font-size: 18px; color: #facc15; }
    label { display: block; font-size: 13px; color: #cbd5e1; margin: 10px 0 4px; }
    input, select { width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #334155; background: #0b1220; color: #fff; font-size: 14px; }
    button.primary { background: #dc2626; color: #fff; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; margin-top: 12px; }
    button.danger { background: #991b1b; color: #fff; border: none; padding: 6px 10px; border-radius: 6px; cursor: pointer; }
    button.toggle { background: #0369a1; color: #fff; border: none; padding: 6px 10px; border-radius: 6px; cursor: pointer; margin-right: 6px; }
    .item { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid #26354d; }
    .item img { width: 72px; height: 48px; object-fit: cover; border-radius: 6px; background: #0b1220; }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin-bottom: 20px; }
    .stat-card { background: #162032; border: 1px solid #26354d; border-radius: 12px; padding: 16px; }
    .stat-label { font-size: 12px; color: #94a3b8; }
    .stat-val { font-size: 28px; font-weight: 800; color: #facc15; margin-top: 6px; }
    .hidden { display: none !important; }
    .err { color: #f87171; font-size: 13px; margin-top: 8px; }
    .ok { color: #4ade80; font-size: 13px; margin-top: 8px; }
    @media (max-width: 720px) {
      .layout { flex-direction: column; }
      .sidebar { width: 100%; border-right: none; border-bottom: 1px solid #26354d; }
    }
  </style>
</head>
<body>
  <!-- Login View -->
  <div id="loginView" class="card" style="max-width:420px;margin:60px auto;">
    <h2>Admin Web Login</h2>
    <label>Admin Email</label>
    <input id="email" type="email" placeholder="psdgandepalli@gmail.com" />
    <label>Password</label>
    <input id="password" type="password" placeholder="Password" />
    <button class="primary" style="width:100%;" onclick="login()">Login as Admin</button>
    <div id="loginMsg" class="err"></div>
  </div>

  <!-- Dashboard with Sidebar -->
  <div id="dashView" class="layout hidden">
    <aside class="sidebar">
      <div class="brand">
        తెలుగు వార్తలు
        <span>Admin Web Panel</span>
      </div>
      <button id="nav-dashboard" class="nav-btn active" onclick="switchTab('dashboard')">📊 Dashboard</button>
      <button id="nav-ads" class="nav-btn" onclick="switchTab('ads')">📢 Manage Ads</button>
      <button id="nav-locations" class="nav-btn" onclick="switchTab('locations')">📍 Districts &amp; Mandals</button>
      <button id="nav-news" class="nav-btn" onclick="switchTab('news')">📰 News Feed (15 Days)</button>
      <div class="sidebar-footer">
        <button class="nav-btn" style="color:#f87171;" onclick="logout()">🚪 Logout</button>
      </div>
    </aside>

    <main class="main">
      <!-- Tab 0: Dashboard -->
      <section id="tab-dashboard">
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">Total Reporters</div>
            <div id="st-reporters" class="stat-val">0</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Active Subscriptions</div>
            <div id="st-subs" class="stat-val">0</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Active News (15 Days)</div>
            <div id="st-news" class="stat-val">0</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Active Ads</div>
            <div id="st-ads" class="stat-val">0</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Districts / Mandals</div>
            <div id="st-locs" class="stat-val">0 / 0</div>
          </div>
        </div>
        <div class="card">
          <h2>Recent Reporters</h2>
          <div id="reportersList"></div>
        </div>
      </section>

      <!-- Tab 1: Manage Ads -->
      <section id="tab-ads" class="hidden">
        <div class="card">
          <h2>Add Advertisement (యాడ్ జోడించండి)</h2>
          <label>Banner Image</label>
          <input id="adFile" type="file" accept="image/*" />
          <label>Title / Business Name (Optional)</label>
          <input id="adTitle" type="text" placeholder="Business name" />
          <label>Click Action Link (WhatsApp / tel: / https://)</label>
          <input id="adUrl" type="url" placeholder="https://wa.me/919876543210" />
          <label>Target Mandal</label>
          <select id="adMandal"></select>
          <label><input id="adActive" type="checkbox" checked style="width:auto;margin-right:6px;" /> Active</label>
          <button class="primary" onclick="createAd()">Publish Ad</button>
          <div id="adMsg"></div>
        </div>
        <div class="card">
          <h2>Existing Advertisements</h2>
          <div id="adList"></div>
        </div>
      </section>

      <!-- Tab 2: Manage Districts & Mandals -->
      <section id="tab-locations" class="hidden">
        <div class="card">
          <h2>Manage Districts &amp; Mandals</h2>
          <label>Select District (జిల్లా ఎంచుకోండి)</label>
          <select id="distSelect" onchange="onDistrictSelectChange()"></select>
          <div id="newDistWrap" class="hidden">
            <label>New District Name (కొత్త జిల్లా)</label>
            <input id="newDistInput" type="text" placeholder="జిల్లా పేరు" />
          </div>
          <label>Mandal Name (మండలం పేరు)</label>
          <input id="mandalInput" type="text" placeholder="మండలం పేరు" />
          <button class="primary" onclick="addLocation()">Add Mandal</button>
          <div id="locMsg"></div>
        </div>
        <div class="card">
          <h2>Configured Locations</h2>
          <div id="locList"></div>
        </div>
      </section>

      <!-- Tab 3: News Feed -->
      <section id="tab-news" class="hidden">
        <div class="card">
          <h2>Active News Posts (Last 15 Days)</h2>
          <div id="newsList"></div>
        </div>
      </section>
    </main>
  </div>

  <script>
    const BASE = "";
    let token = localStorage.getItem("admin_jwt") || "";

    async function api(path, opts = {}) {
      const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
      if (token) headers["Authorization"] = "Bearer " + token;
      const res = await fetch(BASE + path, { ...opts, headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      return data;
    }

    function switchTab(tab) {
      ["dashboard", "ads", "locations", "news"].forEach(t => {
        document.getElementById("tab-" + t).classList.toggle("hidden", t !== tab);
        document.getElementById("nav-" + t).classList.toggle("active", t === tab);
      });
    }

    async function init() {
      if (!token) return showLogin();
      try {
        const me = await api("/auth/me");
        if (me.user.role !== "admin") throw new Error("Admin access required");
        showDash();
      } catch {
        logout();
      }
    }

    function showLogin() {
      document.getElementById("loginView").classList.remove("hidden");
      document.getElementById("dashView").classList.add("hidden");
    }

    async function showDash() {
      document.getElementById("loginView").classList.add("hidden");
      document.getElementById("dashView").classList.remove("hidden");
      await Promise.all([loadStats(), loadLocations(), loadAds(), loadNews()]);
    }

    async function loadStats() {
      const s = await api("/admin/stats");
      document.getElementById("st-reporters").textContent = s.totalReporters;
      document.getElementById("st-subs").textContent = s.activeSubscriptions;
      document.getElementById("st-news").textContent = s.activeNews;
      document.getElementById("st-ads").textContent = s.activeAds;
      document.getElementById("st-locs").textContent = s.totalDistricts + " / " + s.totalMandals;
      const reps = s.recentReporters || [];
      document.getElementById("reportersList").innerHTML = reps.length === 0
        ? "<p style='color:#94a3b8'>No reporters registered yet.</p>"
        : reps.map(r =>
          '<div class="item"><div><strong>' + r.name + '</strong> (' + r.email + ')<br>'
          + '<small style="color:#94a3b8">' + r.mandal + ' • ' + r.district + ' • ' + (r.phone || '') + '</small></div>'
          + '<span style="font-size:12px;color:' + (r.is_subscribed ? '#4ade80' : '#facc15') + '">'
          + (r.is_subscribed ? 'Subscribed' : 'Free') + '</span></div>'
        ).join("");
    }

    async function login() {
      const msg = document.getElementById("loginMsg");
      msg.textContent = "";
      try {
        const data = await api("/auth/login", {
          method: "POST",
          body: JSON.stringify({
            email: document.getElementById("email").value,
            password: document.getElementById("password").value
          })
        });
        if (data.user.role !== "admin") {
          msg.textContent = "ఈ అకౌంట్‌కు Admin అనుమతి లేదు.";
          return;
        }
        token = data.token;
        localStorage.setItem("admin_jwt", token);
        await showDash();
      } catch (e) {
        msg.textContent = e.message;
      }
    }

    function logout() {
      token = "";
      localStorage.removeItem("admin_jwt");
      showLogin();
    }

    function onDistrictSelectChange() {
      const sel = document.getElementById("distSelect").value;
      document.getElementById("newDistWrap").classList.toggle("hidden", sel !== "__NEW__");
    }

    async function loadLocations() {
      const data = await api("/locations");
      const locs = data.locations || [];
      const districts = [...new Set(locs.map(l => l.district))];
      const mandals = [...new Set(locs.map(l => l.mandal))];

      const distSelect = document.getElementById("distSelect");
      distSelect.innerHTML = districts.map(d => '<option value="' + d + '">' + d + '</option>').join("")
        + '<option value="__NEW__">+ Add New District (కొత్త జిల్లా)</option>';
      onDistrictSelectChange();

      const adMandal = document.getElementById("adMandal");
      adMandal.innerHTML = '<option value="All">All Mandals</option>'
        + mandals.map(m => '<option value="' + m + '">' + m + '</option>').join("");

      document.getElementById("locList").innerHTML = locs.map(l =>
        '<div class="item"><div><strong>' + l.mandal + '</strong><br><small style="color:#94a3b8">' + l.district + '</small></div>'
        + '<button class="danger" onclick="delLocation(\\'' + l.id + '\\')">Delete</button></div>'
      ).join("");
    }

    async function addLocation() {
      const msg = document.getElementById("locMsg");
      msg.textContent = "";
      const sel = document.getElementById("distSelect").value;
      const district = sel === "__NEW__" ? document.getElementById("newDistInput").value : sel;
      const mandal = document.getElementById("mandalInput").value;
      try {
        await api("/admin/locations", { method: "POST", body: JSON.stringify({ district, mandal }) });
        document.getElementById("mandalInput").value = "";
        document.getElementById("newDistInput").value = "";
        msg.className = "ok";
        msg.textContent = "Added successfully!";
        await loadLocations();
      } catch (e) {
        msg.className = "err";
        msg.textContent = e.message;
      }
    }

    async function delLocation(id) {
      await api("/admin/locations/" + id, { method: "DELETE" });
      await loadLocations();
    }

    function fileToBase64(file) {
      return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
    }

    async function loadAds() {
      const data = await api("/admin/ads");
      const ads = data.ads || [];
      document.getElementById("adList").innerHTML = ads.length === 0
        ? "<p style='color:#94a3b8'>No ads yet.</p>"
        : ads.map(a =>
          '<div class="item"><div style="display:flex;gap:12px;align-items:center;">'
          + '<img src="' + a.imageUrl + '" />'
          + '<div><strong>' + (a.title || "Untitled Ad") + '</strong> (' + (a.isActive ? "Active" : "Off") + ')<br>'
          + '<small style="color:#94a3b8">Mandal: ' + a.targetMandal + ' • ' + a.clickUrl + '</small></div></div>'
          + '<div><button class="toggle" onclick="toggleAd(\\'' + a.adId + '\\',' + (!a.isActive) + ')">' + (a.isActive ? "Turn Off" : "Turn On") + '</button>'
          + '<button class="danger" onclick="delAd(\\'' + a.adId + '\\')">Delete</button></div></div>'
        ).join("");
    }

    async function createAd() {
      const msg = document.getElementById("adMsg");
      msg.textContent = "";
      const file = document.getElementById("adFile").files[0];
      if (!file) { msg.className = "err"; msg.textContent = "Please choose a banner image"; return; }
      try {
        const imageUrl = await fileToBase64(file);
        await api("/admin/ads", {
          method: "POST",
          body: JSON.stringify({
            imageUrl,
            title: document.getElementById("adTitle").value,
            clickUrl: document.getElementById("adUrl").value,
            targetMandal: document.getElementById("adMandal").value,
            isActive: document.getElementById("adActive").checked
          })
        });
        document.getElementById("adTitle").value = "";
        document.getElementById("adUrl").value = "";
        document.getElementById("adFile").value = "";
        msg.className = "ok";
        msg.textContent = "Ad published!";
        await loadAds();
      } catch (e) {
        msg.className = "err";
        msg.textContent = e.message;
      }
    }

    async function toggleAd(id, nextState) {
      await api("/admin/ads/" + id, { method: "PATCH", body: JSON.stringify({ isActive: nextState }) });
      await loadAds();
    }

    async function delAd(id) {
      await api("/admin/ads/" + id, { method: "DELETE" });
      await loadAds();
    }

    async function loadNews() {
      const data = await api("/news?mandal=All");
      const posts = data.posts || [];
      document.getElementById("newsList").innerHTML = posts.length === 0
        ? "<p style='color:#94a3b8'>No active news posts.</p>"
        : posts.map(p =>
          '<div class="item"><div style="display:flex;gap:12px;align-items:center;">'
          + (p.imageUrl ? '<img src="' + p.imageUrl + '" />' : '')
          + '<div><strong>' + p.headline + '</strong><br>'
          + '<small style="color:#94a3b8">' + p.mandal + ' • ' + p.district + ' • By ' + p.reporterName + '</small></div></div></div>'
        ).join("");
    }

    init();
  </script>
</body>
</html>`;
  return c.html(html);
});

export default app;
