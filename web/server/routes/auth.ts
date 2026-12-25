import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { pool } from "../config/db";
import { extractBearerClaims, hashPassword, signToken, verifyPassword } from "../middleware/auth";
import { rateLimit } from "../middleware/security";
import { redisBumpVersion } from "../services/redis";
import { fetchCashfreeOrder } from "../services/cashfree";
import { mapUserRow } from "../utils/mappers";
import {
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  sanitizeText,
} from "../utils/validation";
import { getPlanPriceInr } from "./payments";

export const authRoutes = new Hono();

// Pre-payment check: verifies email availability, mandal availability, and basic details before payment
authRoutes.post(
  "/auth/precheck-registration",
  rateLimit({ prefix: "precheck", maxRequests: 30, windowSeconds: 600 }),
  async (c) => {
    const raw = await c.req.json<{
      email?: string;
      district?: string;
      mandal?: string;
      accountType?: string;
    }>().catch(() => null);

    const email = (raw?.email || "").trim().toLowerCase();
    const district = sanitizeText(raw?.district || "", 80);
    const mandal = sanitizeText(raw?.mandal || "", 80);
    const accountType = raw?.accountType === "poster_maker" ? "poster_maker" : "reporter";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return c.json({ error: "దయచేసి సరైన ఇమెయిల్ నమోదు చేయండి." }, 400);
    }
    if (!district || !mandal) {
      return c.json({ error: "దయచేసి జిల్లా మరియు మండలం ఎంచుకోండి." }, 400);
    }

    const emailTaken = await pool.query(
      `SELECT 1 FROM users WHERE LOWER(email) = $1 LIMIT 1`,
      [email]
    );
    if (emailTaken.rows.length > 0) {
      return c.json(
        {
          error:
            "ఈ ఇమెయిల్ ఇప్పటికే రిజిస్టర్ అయింది. దయచేసి వేరే ఇమెయిల్ ఇవ్వండి లేదా లాగిన్ అవ్వండి.",
        },
        409
      );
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
          {
            error:
              "ఈ మండలానికి ఇప్పటికే రిపోర్టర్ నమోదయ్యారు. దయచేసి వేరే మండలం ఎంచుకోండి.",
          },
          409
        );
      }
    }

    return c.json({ ok: true });
  }
);

// Auth: Register (Poster Maker auto-approved after Cashfree PAID; Public Reporter pending KYC approval)
authRoutes.post(
  "/auth/register",
  rateLimit({ prefix: "register", maxRequests: 15, windowSeconds: 600 }),
  async (c) => {
    const raw = await c.req.json().catch(() => null);
    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration input" },
        400
      );
    }
    const body = parsed.data;

    const uid = randomUUID();
    const passwordHash = hashPassword(body.password);
    const termsVersion = sanitizeText(body.termsVersion || "v1.0", 20);
    const accountType = body.accountType === "poster_maker" ? "poster_maker" : "reporter";
    const paymentPlan = body.paymentPlan === "yearly" ? "yearly" : "monthly";
    const customBrandName =
      accountType === "poster_maker"
        ? sanitizeText(body.customBrandName || "", 80)
        : "";
    const district = sanitizeText(body.district, 80);
    const mandal = sanitizeText(body.mandal, 80);

    const orderId = body.paymentOrderId.trim();
    const paymentProof = `cashfree:${orderId}`;

    const replayCheck = await pool.query(
      `SELECT uid, email, name, designation, phone, photo_url, district, mandal, role,
              is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
              payment_proof_url, payment_plan, approval_status, created_at, terms_accepted_at, terms_version,
              account_type, custom_brand_name
       FROM users WHERE payment_proof_url = $1 LIMIT 1`,
      [paymentProof]
    );
    if (replayCheck.rows.length > 0) {
      const existing = replayCheck.rows[0];
      if (String(existing.email).toLowerCase() === body.email.toLowerCase()) {
        const user = mapUserRow(existing);
        const token = signToken({ uid: String(user.uid), role: String(user.role) });
        return c.json({ token, user }, 200);
      }
      return c.json({ error: "This Cashfree payment order has already been used." }, 409);
    }

    const order = await fetchCashfreeOrder(orderId);
    if (!order.paid) {
      return c.json(
        { error: `Payment not completed yet (${order.orderStatus})` },
        400
      );
    }
    const expectedAmount = await getPlanPriceInr(accountType, paymentPlan);
    if (order.orderAmount + 0.01 < expectedAmount) {
      return c.json({ error: "Paid amount does not match selected plan" }, 400);
    }

    const approvalStatus = accountType === "poster_maker" ? "approved" : "pending";
    const intervalDays = paymentPlan === "yearly" ? "365 days" : "30 days";

    if (accountType === "reporter") {
      const existingMandal = await pool.query(
        `SELECT 1 FROM users
         WHERE district = $1 AND mandal = $2
           AND role = 'reporter'
           AND COALESCE(account_type, 'reporter') = 'reporter'
           AND approval_status IN ('pending', 'approved')
         LIMIT 1`,
        [district, mandal]
      );
      if (existingMandal.rows.length > 0) {
        return c.json(
          {
            error:
              "ఈ మండలానికి ఇప్పటికే రిపోర్టర్ నమోదయ్యారు. దయచేసి వేరే మండలం ఎంచుకోండి.",
          },
          409
        );
      }
    }

    try {
      const { rows } = await pool.query(
        `INSERT INTO users (
           uid, email, password_hash, name, designation, phone, photo_url,
           district, mandal, role, is_subscribed, subscription_expiry,
           aadhar_front_url, aadhar_back_url, payment_proof_url, payment_plan,
           approval_status, terms_accepted_at, terms_version, account_type, custom_brand_name
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'reporter', TRUE, NOW() + ($10)::interval,
                 $11, $12, $13, $14, $15, NOW(), $16, $17, $18)
         RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role,
                   is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
                   payment_proof_url, payment_plan, approval_status, created_at, terms_accepted_at, terms_version,
                   account_type, custom_brand_name`,
        [
          uid,
          body.email.toLowerCase(),
          passwordHash,
          sanitizeText(body.name, 80),
          sanitizeText(
            body.designation ||
              (accountType === "poster_maker" ? "Poster Maker" : "News Reporter"),
            60
          ),
          sanitizeText(body.phone || "", 20),
          (body.photoUrl || "").trim(),
          district,
          mandal,
          intervalDays,
          (body.aadharFrontUrl || "").trim(),
          (body.aadharBackUrl || "").trim(),
          paymentProof,
          paymentPlan,
          approvalStatus,
          termsVersion,
          accountType,
          customBrandName,
        ]
      );
      const user = mapUserRow(rows[0]);
      if (accountType === "reporter") {
        await redisBumpVersion("ver:locations");
      }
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
    const raw = await c.req.json().catch(() => null);
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return c.json({ error: "Valid email and password are required" }, 400);
    }
    const { rows } = await pool.query(
      `SELECT uid, email, password_hash, name, designation, phone, photo_url, district, mandal, role,
              is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
              payment_proof_url, payment_plan, approval_status, account_type, custom_brand_name
       FROM users WHERE email = $1 LIMIT 1`,
      [parsed.data.email.toLowerCase()]
    );

    if (rows.length === 0 || !verifyPassword(parsed.data.password, rows[0].password_hash)) {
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

// Auth: Update Profile (district/mandal locked to preserve 1-reporter-per-mandal & KYC integrity)
authRoutes.put("/auth/profile", async (c) => {
  const claims = extractBearerClaims(c.req.header("Authorization"));
  if (!claims) return c.json({ error: "Unauthorized" }, 401);

  const raw = await c.req.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || "Invalid profile input" }, 400);
  }
  const body = parsed.data;

  const { rows } = await pool.query(
    `UPDATE users
     SET name = $1,
         designation = $2,
         phone = $3,
         photo_url = COALESCE($4, photo_url),
         custom_brand_name = CASE
           WHEN account_type = 'poster_maker' AND $5::text IS NOT NULL THEN $5
           ELSE custom_brand_name
         END
     WHERE uid = $6
     RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role,
               is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
               payment_proof_url, payment_plan, approval_status, account_type, custom_brand_name`,
    [
      sanitizeText(body.name, 80),
      sanitizeText(body.designation, 60),
      sanitizeText(body.phone, 20),
      body.photoUrl ?? null,
      body.customBrandName !== undefined
        ? sanitizeText(body.customBrandName, 80)
        : null,
      claims.uid,
    ]
  );
  if (rows.length === 0) return c.json({ error: "User not found" }, 404);
  return c.json({ user: mapUserRow(rows[0], true) });
});
