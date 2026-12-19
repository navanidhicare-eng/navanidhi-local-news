-- Telugu News & Poster Maker - Neon Postgres Schema

CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  designation TEXT NOT NULL DEFAULT 'News Reporter',
  phone TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL,
  mandal TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'reporter' CHECK (role IN ('reporter', 'admin')),
  is_subscribed BOOLEAN NOT NULL DEFAULT FALSE,
  subscription_expiry TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS news_posts (
  post_id TEXT PRIMARY KEY,
  headline TEXT NOT NULL,
  body_text TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL,
  mandal TEXT NOT NULL,
  reporter_uid TEXT REFERENCES users(uid) ON DELETE SET NULL,
  reporter_name TEXT NOT NULL,
  reporter_phone TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expire_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '15 days')
);

CREATE INDEX IF NOT EXISTS idx_news_posts_active_mandal
  ON news_posts (expire_at DESC, mandal);

CREATE TABLE IF NOT EXISTS ads (
  ad_id TEXT PRIMARY KEY,
  image_url TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  click_url TEXT NOT NULL,
  target_mandal TEXT NOT NULL DEFAULT 'All',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ads_active_mandal
  ON ads (is_active, target_mandal, created_at DESC);

CREATE TABLE IF NOT EXISTS locations (
  id TEXT PRIMARY KEY,
  district TEXT NOT NULL,
  mandal TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(district, mandal)
);
