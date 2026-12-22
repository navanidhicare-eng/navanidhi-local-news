import { createHash, createHmac } from "node:crypto";

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBucket: string;
  privateBucket: string;
  publicUrl: string;
}

export function getR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || "";
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || "";
  const publicBucket = process.env.R2_PUBLIC_BUCKET?.trim() || "navanidhi-media";
  const privateBucket = process.env.R2_PRIVATE_BUCKET?.trim() || "navanidhi-kyc";
  const publicUrl = (process.env.R2_PUBLIC_URL?.trim() || "").replace(/\/+$/, "");

  if (!accountId || !accessKeyId || !secretAccessKey || !publicUrl) {
    return null;
  }
  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    publicBucket,
    privateBucket,
    publicUrl,
  };
}

function sha256Hex(data: string | Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

function getSigningKey(secretAccessKey: string, dateStamp: string): Buffer {
  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, "auto");
  const kService = hmacSha256(kRegion, "s3");
  return hmacSha256(kService, "aws4_request");
}

function encodeS3Path(key: string): string {
  return key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

/**
 * Generates an AWS SigV4 presigned URL for Cloudflare R2 (PUT upload or GET private read).
 */
export function createPresignedR2Url(opts: {
  bucket: string;
  key: string;
  method: "GET" | "PUT";
  expiresIn?: number;
}): string | null {
  const cfg = getR2Config();
  if (!cfg) return null;

  const expiresIn = Math.min(Math.max(opts.expiresIn ?? 300, 60), 3600);
  const host = `${cfg.accountId}.r2.cloudflarestorage.com`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const encodedKey = encodeS3Path(opts.key);
  const canonicalUri = `/${opts.bucket}/${encodedKey}`;

  const queryParams: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${cfg.accessKeyId}/${credentialScope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(expiresIn),
    "X-Amz-SignedHeaders": "host",
  };

  const canonicalQuery = Object.keys(queryParams)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(queryParams[k])}`)
    .join("&");

  const canonicalHeaders = `host:${host}\n`;
  const canonicalRequest = [
    opts.method,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = getSigningKey(cfg.secretAccessKey, dateStamp);
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");

  return `https://${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

export async function putR2Object(
  bucket: string,
  key: string,
  body: Uint8Array,
  contentType: string
): Promise<boolean> {
  const cfg = getR2Config();
  if (!cfg || !key) return false;

  const host = `${cfg.accountId}.r2.cloudflarestorage.com`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const canonicalUri = `/${bucket}/${encodeS3Path(key)}`;
  const payloadHash = sha256Hex(body);

  const canonicalHeaders = [
    `host:${host}`,
    `x-amz-content-sha256:${payloadHash}`,
    `x-amz-date:${amzDate}`,
    "",
  ].join("\n");
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "PUT",
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = getSigningKey(cfg.secretAccessKey, dateStamp);
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");

  const res = await fetch(`https://${host}${canonicalUri}`, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
      "x-amz-date": amzDate,
      "x-amz-content-sha256": payloadHash,
      Authorization: `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
    body: Buffer.from(body),
  });
  return res.ok;
}

/**
 * Deletes an object from Cloudflare R2 using SigV4 Authorization header.
 */
export async function deleteR2Object(bucket: string, key: string): Promise<boolean> {
  const cfg = getR2Config();
  if (!cfg || !key) return false;

  const host = `${cfg.accountId}.r2.cloudflarestorage.com`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const canonicalUri = `/${bucket}/${encodeS3Path(key)}`;
  const payloadHash = sha256Hex("");

  const canonicalHeaders = [
    `host:${host}`,
    `x-amz-content-sha256:${payloadHash}`,
    `x-amz-date:${amzDate}`,
    "",
  ].join("\n");
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "DELETE",
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = getSigningKey(cfg.secretAccessKey, dateStamp);
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");

  const res = await fetch(`https://${host}${canonicalUri}`, {
    method: "DELETE",
    headers: {
      "x-amz-date": amzDate,
      "x-amz-content-sha256": payloadHash,
      Authorization: `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
  });
  return res.ok || res.status === 404;
}

/**
 * Deletes a public R2 media object if the URL belongs to R2_PUBLIC_URL.
 */
export async function deletePublicR2Url(url: string | null | undefined): Promise<void> {
  const cfg = getR2Config();
  if (!cfg || !url) return;
  const prefix = `${cfg.publicUrl}/`;
  if (!url.startsWith(prefix)) return;
  const key = decodeURIComponent(url.slice(prefix.length).split("?")[0]);
  if (key) {
    await deleteR2Object(cfg.publicBucket, key).catch(() => false);
  }
}

/**
 * Converts a private `r2://kyc/...` reference into a short-lived signed GET URL.
 * Non-R2 URLs (existing HTTPS or empty strings) are returned unchanged.
 */
export function resolvePrivateMediaUrl(value: string | null | undefined): string {
  if (!value) return "";
  if (!value.startsWith("r2://")) return value;
  const cfg = getR2Config();
  if (!cfg) return "";
  const key = value.slice("r2://".length);
  return (
    createPresignedR2Url({
      bucket: cfg.privateBucket,
      key,
      method: "GET",
      expiresIn: 600,
    }) || ""
  );
}

async function listR2BucketUsage(
  cfg: R2Config,
  bucket: string
): Promise<{ bytes: number; objects: number; truncated: boolean }> {
  const host = `${cfg.accountId}.r2.cloudflarestorage.com`;
  let continuationToken: string | null = null;
  let bytes = 0;
  let objects = 0;
  let truncated = false;

  for (let page = 0; page < 10; page++) {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
    const dateStamp = amzDate.slice(0, 8);
    const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
    const payloadHash = sha256Hex("");

    const queryObj: Record<string, string> = { "list-type": "2" };
    if (continuationToken) queryObj["continuation-token"] = continuationToken;
    const canonicalQuery = Object.keys(queryObj)
      .sort()
      .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(queryObj[k])}`)
      .join("&");

    const canonicalUri = `/${bucket}`;
    const canonicalHeaders = `host:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
    const canonicalRequest = [
      "GET",
      canonicalUri,
      canonicalQuery,
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join("\n");

    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join("\n");

    const signingKey = getSigningKey(cfg.secretAccessKey, dateStamp);
    const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");

    const res = await fetch(`https://${host}${canonicalUri}?${canonicalQuery}`, {
      method: "GET",
      headers: {
        "x-amz-date": amzDate,
        "x-amz-content-sha256": payloadHash,
        Authorization: `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
      },
    });
    if (!res.ok) break;
    const xml = await res.text();

    const sizeMatches = xml.matchAll(/<Size>(\d+)<\/Size>/g);
    for (const m of sizeMatches) {
      bytes += Number(m[1]) || 0;
      objects += 1;
    }

    const isTruncated = /<IsTruncated>true<\/IsTruncated>/.test(xml);
    const nextMatch = xml.match(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/);
    if (isTruncated && nextMatch?.[1]) {
      continuationToken = nextMatch[1]
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
      if (page === 9) truncated = true;
    } else {
      break;
    }
  }

  return { bytes, objects, truncated };
}

export interface R2StorageStats {
  configured: boolean;
  publicBytes: number;
  publicObjects: number;
  privateBytes: number;
  privateObjects: number;
  totalBytes: number;
  totalObjects: number;
  truncated: boolean;
}

export async function getR2StorageStats(): Promise<R2StorageStats> {
  const cfg = getR2Config();
  if (!cfg) {
    return {
      configured: false,
      publicBytes: 0,
      publicObjects: 0,
      privateBytes: 0,
      privateObjects: 0,
      totalBytes: 0,
      totalObjects: 0,
      truncated: false,
    };
  }
  const [pub, priv] = await Promise.all([
    listR2BucketUsage(cfg, cfg.publicBucket),
    listR2BucketUsage(cfg, cfg.privateBucket),
  ]);
  return {
    configured: true,
    publicBytes: pub.bytes,
    publicObjects: pub.objects,
    privateBytes: priv.bytes,
    privateObjects: priv.objects,
    totalBytes: pub.bytes + priv.bytes,
    totalObjects: pub.objects + priv.objects,
    truncated: pub.truncated || priv.truncated,
  };
}
