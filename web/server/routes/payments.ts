import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { pool } from "../config/db";
import { extractBearerClaims, hashPassword } from "../middleware/auth";
import { rateLimit } from "../middleware/security";
import { createCashfreeOrder, fetchCashfreeOrder, getCashfreeConfig } from "../services/cashfree";
import { redisBumpVersion } from "../services/redis";
import { mapUserRow } from "../utils/mappers";
import { sanitizeText } from "../utils/validation";

export const paymentRoutes = new Hono();

let pendingTableReady = false;
async function ensurePendingRegistrationsTable(): Promise<void> {
  if (pendingTableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pending_registrations (
      order_id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      designation TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      district TEXT NOT NULL,
      mandal TEXT NOT NULL,
      aadhar_front_url TEXT NOT NULL DEFAULT '',
      aadhar_back_url TEXT NOT NULL DEFAULT '',
      payment_plan TEXT NOT NULL DEFAULT 'monthly',
      account_type TEXT NOT NULL DEFAULT 'reporter',
      custom_brand_name TEXT NOT NULL DEFAULT '',
      terms_version TEXT NOT NULL DEFAULT 'v1.0',
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  pendingTableReady = true;
}

export async function completePendingRegistration(
  orderId: string,
  orderAmount: number
): Promise<void> {
  await ensurePendingRegistrationsTable();
  const { rows: pendRows } = await pool.query(
    `SELECT * FROM pending_registrations WHERE order_id = $1 LIMIT 1`,
    [orderId]
  );
  if (pendRows.length === 0) return;
  const p = pendRows[0];
  if (p.completed) return;

  const accountType = p.account_type === "poster_maker" ? "poster_maker" : "reporter";
  const paymentPlan = p.payment_plan === "yearly" ? "yearly" : "monthly";
  const expectedAmount = await getPlanPriceInr(accountType, paymentPlan);
  if (orderAmount + 0.01 < expectedAmount) return;

  const paymentProof = `cashfree:${orderId}`;
  const existing = await pool.query(
    `SELECT uid FROM users WHERE payment_proof_url = $1 OR LOWER(email) = LOWER($2) LIMIT 1`,
    [paymentProof, String(p.email)]
  );
  if (existing.rows.length > 0) {
    await pool.query(
      `UPDATE pending_registrations SET completed = TRUE WHERE order_id = $1`,
      [orderId]
    );
    return;
  }

  const uid = randomUUID();
  const approvalStatus = accountType === "poster_maker" ? "approved" : "pending";
  const intervalDays = paymentPlan === "yearly" ? "365 days" : "30 days";

  try {
    await pool.query(
      `INSERT INTO users (
         uid, email, password_hash, name, designation, phone, photo_url,
         district, mandal, role, is_subscribed, subscription_expiry,
         aadhar_front_url, aadhar_back_url, payment_proof_url, payment_plan,
         approval_status, terms_accepted_at, terms_version, account_type, custom_brand_name
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'reporter', TRUE, NOW() + ($10)::interval,
               $11, $12, $13, $14, $15, NOW(), $16, $17, $18)`,
      [
        uid,
        String(p.email).toLowerCase(),
        String(p.password_hash),
        String(p.name),
        String(p.designation || (accountType === "poster_maker" ? "Poster Maker" : "News Reporter")),
        String(p.phone || ""),
        String(p.photo_url || ""),
        String(p.district),
        String(p.mandal),
        intervalDays,
        String(p.aadhar_front_url || ""),
        String(p.aadhar_back_url || ""),
        paymentProof,
        paymentPlan,
        approvalStatus,
        String(p.terms_version || "v1.0"),
        accountType,
        String(p.custom_brand_name || ""),
      ]
    );
    if (accountType === "reporter") {
      await redisBumpVersion("ver:locations");
    }
    await pool.query(
      `UPDATE pending_registrations SET completed = TRUE WHERE order_id = $1`,
      [orderId]
    );
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr.code === "23505") {
      await pool.query(
        `UPDATE pending_registrations SET completed = TRUE WHERE order_id = $1`,
        [orderId]
      );
    }
  }
}

export async function getPlanPriceInr(
  accountType: string,
  paymentPlan: string
): Promise<number> {
  const { rows } = await pool.query(
    `SELECT key, value FROM app_settings
     WHERE key IN ('monthly_price', 'yearly_price', 'poster_monthly_price', 'poster_yearly_price')`
  );
  const map: Record<string, number> = {
    monthly_price: 99,
    yearly_price: 999,
    poster_monthly_price: 99,
    poster_yearly_price: 999,
  };
  for (const r of rows) {
    const val = Number(r.value);
    if (!Number.isNaN(val) && val > 0) {
      map[String(r.key)] = val;
    }
  }
  const isPoster = accountType === "poster_maker";
  const isYearly = paymentPlan === "yearly";
  if (isPoster) {
    return isYearly ? map.poster_yearly_price : map.poster_monthly_price;
  }
  return isYearly ? map.yearly_price : map.monthly_price;
}

paymentRoutes.post(
  "/payments/create-order",
  rateLimit({ prefix: "cf_order", maxRequests: 25, windowSeconds: 600 }),
  async (c) => {
    const body = await c.req.json<{
      accountType?: string;
      paymentPlan?: string;
      district?: string;
      mandal?: string;
      customerName?: string;
      customerEmail?: string;
      customerPhone?: string;
      customerId?: string;
      registration?: {
        email?: string;
        password?: string;
        name?: string;
        designation?: string;
        phone?: string;
        district?: string;
        mandal?: string;
        photoUrl?: string;
        aadharFrontUrl?: string;
        aadharBackUrl?: string;
        customBrandName?: string;
        termsVersion?: string;
      };
    }>();

    const accountType =
      body.accountType === "poster_maker" ? "poster_maker" : "reporter";
    const customerEmail = (body.customerEmail || "").trim().toLowerCase();
    if (customerEmail) {
      const emailTaken = await pool.query(
        `SELECT 1 FROM users WHERE LOWER(email) = $1 LIMIT 1`,
        [customerEmail]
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
    }
    if (accountType === "reporter" && body.district && body.mandal) {
      const taken = await pool.query(
        `SELECT 1 FROM users
         WHERE district = $1 AND mandal = $2
           AND role = 'reporter'
           AND COALESCE(account_type, 'reporter') = 'reporter'
           AND approval_status IN ('pending', 'approved')
         LIMIT 1`,
        [body.district, body.mandal]
      );
      if (taken.rows.length > 0) {
        return c.json(
          {
            error:
              "ఈ మండలానికి ఇప్పటికే రిపోర్టర్ నమోదయ్యారు. దయచేసి వేరే మండలం ఎంచుకోండి.",
          },
          409
        );
      }
    }
    const paymentPlan = body.paymentPlan === "yearly" ? "yearly" : "monthly";
    const amount = await getPlanPriceInr(accountType, paymentPlan);

    const orderId = `cf_${Date.now()}_${randomUUID().slice(0, 8)}`;
    const host =
      c.req.header("x-forwarded-host") || c.req.header("host") || "localhost:3000";
    const proto = c.req.header("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
    const returnUrl = `${proto}://${host}/api/payments/callback?order_id={order_id}`;

    try {
      const order = await createCashfreeOrder({
        orderId,
        amount,
        customerId: body.customerId || `cust_${randomUUID().slice(0, 10)}`,
        customerName: body.customerName || "Navanidhi Reporter",
        customerEmail: body.customerEmail || "reporter@navanidhi.local",
        customerPhone: body.customerPhone || "9999999999",
        returnUrl,
      });

      const reg = body.registration;
      if (
        reg &&
        reg.email &&
        reg.password &&
        reg.password.length >= 6 &&
        reg.name &&
        reg.district &&
        reg.mandal
      ) {
        await ensurePendingRegistrationsTable();
        await pool.query(
          `INSERT INTO pending_registrations (
             order_id, email, password_hash, name, designation, phone, photo_url,
             district, mandal, aadhar_front_url, aadhar_back_url, payment_plan,
             account_type, custom_brand_name, terms_version
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
           ON CONFLICT (order_id) DO NOTHING`,
          [
            order.orderId,
            reg.email.trim().toLowerCase(),
            hashPassword(reg.password),
            sanitizeText(reg.name, 80),
            sanitizeText(
              reg.designation || (accountType === "poster_maker" ? "Poster Maker" : "News Reporter"),
              60
            ),
            sanitizeText(reg.phone || "", 20),
            (reg.photoUrl || "").trim(),
            sanitizeText(reg.district, 80),
            sanitizeText(reg.mandal, 80),
            (reg.aadharFrontUrl || "").trim(),
            (reg.aadharBackUrl || "").trim(),
            paymentPlan,
            accountType,
            accountType === "poster_maker" ? sanitizeText(reg.customBrandName || "", 80) : "",
            sanitizeText(reg.termsVersion || "v1.0", 20),
          ]
        );
      }

      return c.json({
        orderId: order.orderId,
        paymentSessionId: order.paymentSessionId,
        amount,
        currency: "INR",
        environment: order.environment,
        checkoutUrl: `${proto}://${host}/pay?session_id=${encodeURIComponent(
          order.paymentSessionId
        )}&env=${encodeURIComponent(order.environment)}&order_id=${encodeURIComponent(
          order.orderId
        )}`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create payment order";
      return c.json({ error: msg }, 502);
    }
  }
);

paymentRoutes.get("/payments/callback", async (c) => {
  const orderId = c.req.query("order_id") || "";
  let paid = false;
  let status = "UNKNOWN";
  if (orderId) {
    try {
      const result = await fetchCashfreeOrder(orderId);
      paid = result.paid;
      status = result.orderStatus;
      if (paid) {
        await completePendingRegistration(orderId, result.orderAmount).catch(() => {});
      }
    } catch {
      status = "PENDING";
    }
  }

  return c.html(`<!doctype html>
<html lang="te">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Payment Status — నవనిధి లోకల్ న్యూస్</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f1419; color: #f8fafc; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; padding: 24px; text-align: center; }
    .card { max-width: 380px; background: #19212c; border: 1px solid #2a3544; border-radius: 16px; padding: 28px; }
    .badge { display: inline-block; padding: 6px 14px; border-radius: 999px; font-weight: 700; font-size: 13px; margin-bottom: 12px; }
    .ok { background: #16a34a; color: #fff; }
    .warn { background: #b45309; color: #fff; }
    p { color: #94a3b8; font-size: 14px; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge ${paid ? "ok" : "warn"}">${paid ? "PAYMENT SUCCESSFUL" : `STATUS: ${status}`}</span>
    <h2>${paid ? "పేమెంట్ విజయవంతమైంది!" : "పేమెంట్ పరిశీలనలో ఉంది"}</h2>
    <p>ఇప్పుడు ఈ ట్యాబ్ మూసివేసి యాప్‌కి తిరిగి వెళ్ళండి. అక్కడ <b>"Verify Payment"</b> లేదా <b>"Submit"</b> నొక్కండి.</p>
    <p style="font-family:monospace;font-size:12px;">Order: ${orderId.replace(/[^a-zA-Z0-9_-]/g, "")}</p>
  </div>
</body>
</html>`);
});

paymentRoutes.get("/payments/status/:orderId", async (c) => {
  const orderId = c.req.param("orderId");
  try {
    const result = await fetchCashfreeOrder(orderId);
    if (result.paid) {
      await completePendingRegistration(orderId, result.orderAmount).catch(() => {});
    }
    return c.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to verify order";
    return c.json({ error: msg }, 502);
  }
});

paymentRoutes.post("/payments/verify-and-activate", async (c) => {
  const claims = extractBearerClaims(c.req.header("Authorization"));
  if (!claims) return c.json({ error: "Unauthorized" }, 401);

  const body = await c.req.json<{
    orderId: string;
    paymentPlan?: string;
  }>();
  if (!body.orderId) {
    return c.json({ error: "orderId is required" }, 400);
  }

  const paymentPlan = body.paymentPlan === "yearly" ? "yearly" : "monthly";
  const paymentProof = `cashfree:${body.orderId.trim()}`;
  const replay = await pool.query(
    `SELECT uid FROM users WHERE payment_proof_url = $1 AND uid <> $2 LIMIT 1`,
    [paymentProof, claims.uid]
  );
  if (replay.rows.length > 0) {
    return c.json({ error: "This Cashfree payment order has already been used." }, 409);
  }

  const order = await fetchCashfreeOrder(body.orderId);
  if (!order.paid) {
    return c.json(
      { error: `Payment not completed yet (${order.orderStatus})`, order },
      400
    );
  }

  const { rows: userRows } = await pool.query(
    `SELECT account_type FROM users WHERE uid = $1 LIMIT 1`,
    [claims.uid]
  );
  if (userRows.length === 0) return c.json({ error: "User not found" }, 404);

  const accountType = String(userRows[0].account_type || "reporter");
  const expectedAmount = await getPlanPriceInr(accountType, paymentPlan);
  if (order.orderAmount + 0.01 < expectedAmount) {
    return c.json({ error: "Paid amount does not match selected plan" }, 400);
  }

  const intervalDays = paymentPlan === "yearly" ? "365 days" : "30 days";
  const { rows } = await pool.query(
    `UPDATE users
     SET is_subscribed = TRUE,
         payment_plan = $1,
         payment_proof_url = $2,
         approval_status = CASE WHEN account_type = 'poster_maker' THEN 'approved' ELSE approval_status END,
         subscription_expiry = NOW() + ($3)::interval
     WHERE uid = $4
     RETURNING uid, email, name, designation, phone, photo_url, district, mandal, role,
               is_subscribed, subscription_expiry, aadhar_front_url, aadhar_back_url,
               payment_proof_url, payment_plan, approval_status, created_at, terms_accepted_at, terms_version,
               account_type, custom_brand_name`,
    [paymentPlan, `cashfree:${order.orderId}`, intervalDays, claims.uid]
  );

  return c.json({ user: mapUserRow(rows[0]), order });
});

paymentRoutes.post("/payments/webhook", async (c) => {
  const rawBody = await c.req.text();
  const signature = c.req.header("x-webhook-signature") || "";
  const timestamp = c.req.header("x-webhook-timestamp") || "";
  if (!signature || !timestamp) {
    return c.json({ error: "Missing Cashfree webhook headers" }, 400);
  }

  try {
    const cfg = await getCashfreeConfig();
    const expected = createHmac("sha256", cfg.secretKey)
      .update(`${timestamp}${rawBody}`)
      .digest("base64");
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      return c.json({ error: "Invalid webhook signature" }, 401);
    }
    try {
      const payload = JSON.parse(rawBody) as {
        data?: { order?: { order_id?: string; order_amount?: number; order_status?: string } };
      };
      const whOrderId = payload.data?.order?.order_id;
      const whStatus = payload.data?.order?.order_status;
      if (whOrderId && whStatus === "PAID") {
        await completePendingRegistration(
          whOrderId,
          Number(payload.data?.order?.order_amount || 0)
        ).catch(() => {});
      }
    } catch {}
    return c.json({ received: true });
  } catch {
    return c.json({ error: "Webhook verification failed" }, 500);
  }
});
