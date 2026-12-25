import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { extractBearerClaims, requireAdmin } from "../middleware/auth";
import { rateLimit } from "../middleware/security";
import { createPresignedR2Url, getR2Config, putR2Object } from "../services/r2";
import { detectImageFormat } from "../utils/validation";

export const mediaRoutes = new Hono();

mediaRoutes.get("/media/proxy", async (c) => {
  const url = (c.req.query("url") || "").trim();
  const cfg = getR2Config();
  if (!cfg || !url.startsWith(`${cfg.publicUrl}/`)) {
    return c.json({ error: "Invalid image URL" }, 400);
  }
  const res = await fetch(url);
  if (!res.ok) return c.json({ error: "Image fetch failed" }, 404);
  const ct = res.headers.get("content-type") || "image/jpeg";
  const buf = await res.arrayBuffer();
  return new Response(buf, {
    status: 200,
    headers: {
      "Content-Type": ct,
      "Cache-Control": "public, max-age=86400",
    },
  });
});

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Presigned R2 upload URL generator for news, ads, and private KYC documents
mediaRoutes.post(
  "/media/presign",
  rateLimit({ prefix: "media", maxRequests: 60, windowSeconds: 300 }),
  async (c) => {
    const cfg = getR2Config();
    if (!cfg) {
      return c.json({ error: "Object storage (R2) is not configured" }, 503);
    }

    const body = await c.req.json<{
      scope: "news" | "ad" | "kyc";
      contentType?: string;
    }>();

    const scope = body.scope;
    if (scope !== "news" && scope !== "ad" && scope !== "kyc") {
      return c.json({ error: "Invalid media scope" }, 400);
    }

    if (scope === "news") {
      const claims = extractBearerClaims(c.req.header("Authorization"));
      if (!claims) return c.json({ error: "Unauthorized" }, 401);
    } else if (scope === "ad") {
      const adminUid = await requireAdmin(c.req.header("Authorization"));
      if (!adminUid) return c.json({ error: "Admin access required" }, 403);
    }

    const ct = (body.contentType || "image/jpeg").toLowerCase();
    const ext = ALLOWED_TYPES[ct];
    if (!ext) {
      return c.json({ error: "Unsupported image contentType" }, 400);
    }

    const ym = new Date().toISOString().slice(0, 7);
    const folder = scope === "ad" ? "ads" : scope;
    const key = `${folder}/${ym}/${randomUUID()}.${ext}`;
    const isPrivate = scope === "kyc";
    const bucket = isPrivate ? cfg.privateBucket : cfg.publicBucket;

    const uploadUrl = createPresignedR2Url({
      bucket,
      key,
      method: "PUT",
      expiresIn: 300,
    });
    if (!uploadUrl) {
      return c.json({ error: "Failed to generate presigned URL" }, 500);
    }

    return c.json({
      uploadUrl,
      key,
      bucket,
      contentType: ct,
      expiresIn: 300,
      publicUrl: isPrivate ? "" : `${cfg.publicUrl}/${key}`,
      storedRef: isPrivate ? `r2://${key}` : `${cfg.publicUrl}/${key}`,
    });
  }
);

// Server-side R2 upload fallback (used by Web clients when R2 bucket CORS is not set)
mediaRoutes.post(
  "/media/upload",
  rateLimit({ prefix: "media", maxRequests: 60, windowSeconds: 300 }),
  async (c) => {
    const cfg = getR2Config();
    if (!cfg) return c.json({ error: "Object storage (R2) is not configured" }, 503);

    const scope = (c.req.query("scope") || "kyc") as "news" | "ad" | "kyc";
    if (scope !== "news" && scope !== "ad" && scope !== "kyc") {
      return c.json({ error: "Invalid media scope" }, 400);
    }
    if (scope === "news") {
      const claims = extractBearerClaims(c.req.header("Authorization"));
      if (!claims) return c.json({ error: "Unauthorized" }, 401);
    } else if (scope === "ad") {
      const adminUid = await requireAdmin(c.req.header("Authorization"));
      if (!adminUid) return c.json({ error: "Admin access required" }, 403);
    }

    const bytes = new Uint8Array(await c.req.arrayBuffer());
    if (bytes.length === 0 || bytes.length > 5 * 1024 * 1024) {
      return c.json({ error: "Image must be between 1 byte and 5 MB" }, 400);
    }

    const detected = detectImageFormat(bytes);
    if (!detected) {
      return c.json(
        { error: "Invalid image file. Only genuine JPEG, PNG, or WebP images are allowed." },
        400
      );
    }

    const ym = new Date().toISOString().slice(0, 7);
    const folder = scope === "ad" ? "ads" : scope;
    const key = `${folder}/${ym}/${randomUUID()}.${detected.ext}`;
    const isPrivate = scope === "kyc";
    const bucket = isPrivate ? cfg.privateBucket : cfg.publicBucket;

    const ok = await putR2Object(bucket, key, bytes, detected.contentType);
    if (!ok) return c.json({ error: "R2 upload failed" }, 502);

    return c.json({
      key,
      bucket,
      publicUrl: isPrivate ? "" : `${cfg.publicUrl}/${key}`,
      storedRef: isPrivate ? `r2://${key}` : `${cfg.publicUrl}/${key}`,
    });
  }
);
