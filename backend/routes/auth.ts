import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { pool } from "../config/db";
import { extractBearerClaims, hashPassword, signToken, verifyPassword } from "../middleware/auth";
import { rateLimit } from "../middleware/security";
import { mapUserRow } from "../utils/mappers";

export const authRoutes = new Hono();

// Auth: Register (always creates role = 'reporter', approval_status = 'pending')
authRoutes.post(
  "/auth/register",
  rateLimit({ prefix: "register", maxRequests: 15, windowSeconds: 600 }),
  async (c) => {
    const body = await c.req.json<{
      email: string;
      password: string;
      name: string;
      designation?: string;
      phone?: string;
      district: string;
      mandal: string;
      photoUrl?: string;
      aadharFrontUrl?: string;
      aadharBackUrl?: string;
      paymentProofUrl?: string;
      paymentPlan?: string;
      termsAccepted?: boolean;
      privacyAccepted?: boolean;
      termsVersion?: string;
      accountType?: string;
      customBrandName?: string;
    }>();

    if (!body.email || !body.password || !body.name) {
      return c.json({ error: "Email, password, and name are required" }, 400);
    }
    if (body.password.length < 6) {
      return c.json({ error: "Password must be at least 6 characters" }, 400);
    }

    const uid = randomUUID();
    const passwordHash = hashPassword(body.password);
    const termsVersion = (body.termsVersion || "v1.0").trim();
    const accountType = body.accountType === "poster_maker" ? "poster_maker" : "reporter";
    const customBrandName =
      accountType === "poster_maker" ? (body.customBrandName || "").trim() : "";

    try {
      const { rows } = await pool.query(
        `INSERT INTO users (
           uid, email, password_hash, name, designation, phone, photo_url,
           district, mandal, role, aadhar_front_url, aadhar_back_url,
           payment_proof_url, payment_plan, approval_status, terms_accepted_at, terms_version,
           account_type, custom_brand_name
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'reporter', $10, $11, $12, $13, 'pending', NOW(), $14, $15, $16)
         RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role,
                   is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
                   payment_proof_url, payment_plan, approval_status, created_at, terms_accepted_at, terms_version,
                   account_type, custom_brand_name`,
        [
          uid,
          body.email.trim().toLowerCase(),
          passwordHash,
          body.name.trim(),
          (body.designation || "News Reporter").trim(),
          (body.phone || "").trim(),
          body.photoUrl || "",
          body.district,
          body.mandal,
          body.aadharFrontUrl || "",
          body.aadharBackUrl || "",
          body.paymentProofUrl || "",
          body.paymentPlan || "monthly",
          termsVersion,
          accountType,
          customBrandName,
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
  }
);

// Auth: Login
authRoutes.post(
  "/auth/login",
  rateLimit({ prefix: "login", maxRequests: 25, windowSeconds: 300 }),
  async (c) => {
    const body = await c.req.json<{ email: string; password: string }>();
    const { rows } = await pool.query(
      `SELECT uid, email, password_hash, name, designation, phone, photo_url, district, mandal, role,
              is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
              payment_proof_url, payment_plan, approval_status, account_type, custom_brand_name
       FROM users WHERE email = $1 LIMIT 1`,
      [(body.email || "").trim().toLowerCase()]
    );

    if (rows.length === 0 || !verifyPassword(body.password || "", rows[0].password_hash)) {
      return c.json({ error: "Invalid email or password" }, 401);
    }

    const user = mapUserRow(rows[0], true);
    const token = signToken({ uid: String(user.uid), role: String(user.role) });
    return c.json({ token, user });
  }
);

// Auth: Current User
authRoutes.get("/auth/me", async (c) => {
  const claims = extractBearerClaims(c.req.header("Authorization"));
  if (!claims) return c.json({ error: "Unauthorized" }, 401);

  const { rows } = await pool.query(
    `SELECT uid, email, name, designation, phone, photo_url, district, mandal, role,
            is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
            payment_proof_url, payment_plan, approval_status, account_type, custom_brand_name
     FROM users WHERE uid = $1 LIMIT 1`,
    [claims.uid]
  );
  if (rows.length === 0) return c.json({ error: "User not found" }, 404);
  return c.json({ user: mapUserRow(rows[0], true) });
});

// Auth: Update Profile
authRoutes.put("/auth/profile", async (c) => {
  const claims = extractBearerClaims(c.req.header("Authorization"));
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
     RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role,
               is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
               payment_proof_url, payment_plan, approval_status, account_type, custom_brand_name`,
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
  return c.json({ user: mapUserRow(rows[0], true) });
});

// Auth: Activate Subscription (Monthly or Yearly)
authRoutes.post("/auth/subscription", async (c) => {
  const claims = extractBearerClaims(c.req.header("Authorization"));
  if (!claims) return c.json({ error: "Unauthorized" }, 401);

  const body = await c.req.json<{ isYearly: boolean }>();
  const days = body.isYearly ? 365 : 30;
  const { rows } = await pool.query(
    `UPDATE users
     SET is_subscribed = TRUE,
         subscription_expiry = NOW() + ($1 || ' days')::interval
     WHERE uid = $2
     RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role,
               is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
               payment_proof_url, payment_plan, approval_status, account_type, custom_brand_name`,
    [days, claims.uid]
  );
  if (rows.length === 0) return c.json({ error: "User not found" }, 404);
  return c.json({ user: mapUserRow(rows[0], true) });
});
