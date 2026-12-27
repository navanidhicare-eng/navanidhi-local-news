import { Hono } from "hono";
import { handle } from "hono/vercel";
import { appCors, securityHeaders } from "@/server/middleware/security";
import { adminRoutes } from "@/server/routes/admin";
import { authRoutes } from "@/server/routes/auth";
import { directoryRoutes } from "@/server/routes/directory";
import { jobsRoutes } from "@/server/routes/jobs";
import { mediaRoutes } from "@/server/routes/media";
import { newsRoutes } from "@/server/routes/news";
import { paymentRoutes } from "@/server/routes/payments";
import { rentalsRoutes } from "@/server/routes/rentals";
import { servicesRoutes } from "@/server/routes/services";
import { getR2Config } from "@/server/services/r2";
import { getRedisConfig } from "@/server/services/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const app = new Hono().basePath("/api");

app.use("*", securityHeaders);
app.use("*", appCors);

app.onError((err, c) => {
  console.error("[API Error]", err.message);
  return c.json({ error: "Internal server error" }, 500);
});

app.get("/health", (c) =>
  c.json({
    ok: true,
    platform: "vercel-nextjs",
    r2: Boolean(getR2Config()),
    redis: Boolean(getRedisConfig()),
  })
);

app.route("/", authRoutes);
app.route("/", mediaRoutes);
app.route("/", newsRoutes);
app.route("/", servicesRoutes);
app.route("/", directoryRoutes);
app.route("/", jobsRoutes);
app.route("/", rentalsRoutes);
app.route("/", paymentRoutes);
app.route("/", adminRoutes);

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);
export const OPTIONS = handle(app);
