import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: false,
  functions: {
    newsapi: {
      name: "Telugu News API",
      source: "backend/index.ts",
      env: {
        R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID ?? "",
        R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID ?? "",
        R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY ?? "",
        R2_PUBLIC_URL: process.env.R2_PUBLIC_URL ?? "",
        R2_PUBLIC_BUCKET: process.env.R2_PUBLIC_BUCKET ?? "navanidhi-media",
        R2_PRIVATE_BUCKET: process.env.R2_PRIVATE_BUCKET ?? "navanidhi-kyc",
        UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL ?? "",
        UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN ?? "",
        JWT_SECRET: process.env.JWT_SECRET ?? "",
      },
    },
  },
  branch: (branch) => {
    if (branch.isDefault) {
      return {};
    }
    if (!branch.exists) {
      return { ttl: "7d" };
    }
    return {};
  },
});
