import { Hono } from "hono";
import { appCors, securityHeaders } from "./middleware/security";
import { adminRoutes } from "./routes/admin";
import { authRoutes } from "./routes/auth";
import { mediaRoutes } from "./routes/media";
import { newsRoutes } from "./routes/news";
import { getR2Config } from "./services/r2";
import { getRedisConfig } from "./services/redis";
import { adminDashboardHtml } from "./views/adminDashboard";

const app = new Hono();

app.use("*", securityHeaders);
app.use("*", appCors);

app.onError((err, c) => {
  console.error("[API Error]", err.message);
  return c.json({ error: "Internal server error" }, 500);
});

app.get("/health", (c) =>
  c.json({ ok: true, r2: Boolean(getR2Config()), redis: Boolean(getRedisConfig()) })
);

app.route("/", authRoutes);
app.route("/", mediaRoutes);
app.route("/", newsRoutes);
app.route("/", adminRoutes);

app.get("/admin", (c) => c.html(adminDashboardHtml));

export default app;
