import { pool } from "../config/db";

export type CashfreeEnv = "sandbox" | "production";

export async function getCashfreeEnv(): Promise<CashfreeEnv> {
  try {
    const { rows } = await pool.query(
      `SELECT value FROM app_settings WHERE key = 'cashfree_env' LIMIT 1`
    );
    const val = rows[0]?.value ? String(rows[0].value).trim().toLowerCase() : "";
    if (val === "production" || val === "sandbox") return val;
  } catch {
    // Fallback to env var if DB setting is not present yet
  }
  return process.env.CASHFREE_ENV?.trim().toLowerCase() === "production"
    ? "production"
    : "sandbox";
}

export async function getCashfreeConfig(): Promise<{
  env: CashfreeEnv;
  appId: string;
  secretKey: string;
  baseUrl: string;
}> {
  const env = await getCashfreeEnv();
  const appId =
    env === "production"
      ? (process.env.CASHFREE_PROD_APP_ID || process.env.CASHFREE_APP_ID || "").trim()
      : (process.env.CASHFREE_SANDBOX_APP_ID || process.env.CASHFREE_APP_ID || "").trim();
  const secretKey =
    env === "production"
      ? (process.env.CASHFREE_PROD_SECRET_KEY || process.env.CASHFREE_SECRET_KEY || "").trim()
      : (process.env.CASHFREE_SANDBOX_SECRET_KEY || process.env.CASHFREE_SECRET_KEY || "").trim();

  if (!appId || !secretKey) {
    throw new Error(
      `Cashfree ${env} credentials are not configured in environment variables.`
    );
  }

  return {
    env,
    appId,
    secretKey,
    baseUrl:
      env === "production"
        ? "https://api.cashfree.com/pg"
        : "https://sandbox.cashfree.com/pg",
  };
}

export async function createCashfreeOrder(params: {
  orderId: string;
  amount: number;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  returnUrl: string;
}) {
  const cfg = await getCashfreeConfig();
  const cleanPhone = params.customerPhone.replace(/\D/g, "").slice(-10);
  const phone = cleanPhone.length === 10 ? cleanPhone : "9999999999";

  const res = await fetch(`${cfg.baseUrl}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-version": "2023-08-01",
      "x-client-id": cfg.appId,
      "x-client-secret": cfg.secretKey,
    },
    body: JSON.stringify({
      order_id: params.orderId,
      order_amount: Number(params.amount.toFixed(2)),
      order_currency: "INR",
      customer_details: {
        customer_id: params.customerId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48),
        customer_name: params.customerName.trim().slice(0, 80) || "Reporter",
        customer_email: params.customerEmail.trim() || "reporter@navanidhi.local",
        customer_phone: phone,
      },
      order_meta: {
        return_url: params.returnUrl,
      },
    }),
  });

  const data = (await res.json()) as {
    order_id?: string;
    payment_session_id?: string;
    order_status?: string;
    message?: string;
  };
  if (!res.ok || !data.payment_session_id) {
    if (res.status === 401) {
      throw new Error(
        `Cashfree ${cfg.env} authentication failed (401). Please verify CASHFREE_${cfg.env === "production" ? "PROD" : "SANDBOX"}_APP_ID / SECRET_KEY and disable IP whitelisting in Cashfree Dashboard.`
      );
    }
    throw new Error(data.message || `Cashfree order creation failed (${res.status})`);
  }

  return {
    orderId: data.order_id || params.orderId,
    paymentSessionId: data.payment_session_id,
    orderStatus: data.order_status || "ACTIVE",
    environment: cfg.env,
  };
}

export async function fetchCashfreeOrder(orderId: string): Promise<{
  orderId: string;
  orderStatus: string;
  orderAmount: number;
  paid: boolean;
}> {
  const cfg = await getCashfreeConfig();
  const res = await fetch(`${cfg.baseUrl}/orders/${encodeURIComponent(orderId)}`, {
    method: "GET",
    headers: {
      "x-api-version": "2023-08-01",
      "x-client-id": cfg.appId,
      "x-client-secret": cfg.secretKey,
    },
  });

  const data = (await res.json()) as {
    order_id?: string;
    order_status?: string;
    order_amount?: number;
    message?: string;
  };
  if (!res.ok) {
    throw new Error(data.message || `Cashfree order lookup failed (${res.status})`);
  }

  const orderStatus = String(data.order_status || "");
  return {
    orderId: String(data.order_id || orderId),
    orderStatus,
    orderAmount: Number(data.order_amount || 0),
    paid: orderStatus === "PAID",
  };
}
