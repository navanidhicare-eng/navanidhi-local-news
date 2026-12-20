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
  aadhar_front_url TEXT NOT NULL DEFAULT '',
  aadhar_back_url TEXT NOT NULL DEFAULT '',
  payment_proof_url TEXT NOT NULL DEFAULT '',
  payment_plan TEXT NOT NULL DEFAULT '',
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  terms_accepted_at TIMESTAMPTZ,
  terms_version TEXT NOT NULL DEFAULT 'v1.0',
  account_type TEXT NOT NULL DEFAULT 'reporter',
  custom_brand_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_reporter_per_mandal
  ON users (district, mandal)
  WHERE role = 'reporter'
    AND COALESCE(account_type, 'reporter') = 'reporter'
    AND approval_status IN ('pending', 'approved');

CREATE TABLE IF NOT EXISTS news_posts (
  post_id TEXT PRIMARY KEY,
  headline TEXT NOT NULL,
  sub_heading TEXT NOT NULL DEFAULT '',
  body_text TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL,
  mandal TEXT NOT NULL,
  reporter_uid TEXT REFERENCES users(uid) ON DELETE SET NULL,
  reporter_name TEXT NOT NULL,
  reporter_phone TEXT NOT NULL DEFAULT '',
  template TEXT NOT NULL DEFAULT 'paperCut',
  is_public_feed BOOLEAN NOT NULL DEFAULT TRUE,
  brand_name TEXT NOT NULL DEFAULT '',
  views_count INTEGER NOT NULL DEFAULT 0,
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
  ad_type TEXT NOT NULL DEFAULT 'standard',
  show_after_news INTEGER NOT NULL DEFAULT 4,
  extra_images JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_reporter_per_mandal
  ON users (district, mandal)
  WHERE role = 'reporter'
    AND COALESCE(account_type, 'reporter') = 'reporter'
    AND approval_status IN ('pending', 'approved');

CREATE INDEX IF NOT EXISTS idx_ads_active_mandal
  ON ads (is_active, target_mandal, created_at DESC);

CREATE TABLE IF NOT EXISTS locations (
  id TEXT PRIMARY KEY,
  district TEXT NOT NULL,
  mandal TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(district, mandal)
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO app_settings (key, value)
VALUES
  ('monthly_price', '99'),
  ('yearly_price', '999'),
  ('poster_monthly_price', '99'),
  ('poster_yearly_price', '999'),
  ('cashfree_env', 'sandbox')
ON CONFLICT (key) DO NOTHING;

INSERT INTO locations (id, district, mandal)
VALUES
  ('loc-1', 'అనకాపల్లి', 'అనకాపల్లి'),
  ('loc-2', 'అనకాపల్లి', 'ఎలమంచిలి'),
  ('loc-3', 'అనకాపల్లి', 'కశింకోట'),
  ('loc-4', 'తూర్పు గోదావరి', 'గండేపల్లి'),
  ('loc-5', 'తూర్పు గోదావరి', 'పెద్దాపురం'),
  ('loc-6', 'తూర్పు గోదావరి', 'సామర్లకోట')
ON CONFLICT (district, mandal) DO NOTHING;
