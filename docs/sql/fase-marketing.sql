-- Fase Marketing (ejecutar manualmente en Supabase SQL Editor ANTES de desplegar; idempotente)

DO $$ BEGIN
  ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'marketing';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE editorial_status AS ENUM ('borrador', 'en_revision', 'publicado');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE discount_type AS ENUM ('percent', 'fixed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE voucher_status AS ENUM ('pendiente_pago', 'activo', 'canjeado', 'anulado', 'vencido');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE reservations
  ADD COLUMN IF NOT EXISTS first_utm_json jsonb,
  ADD COLUMN IF NOT EXISTS ab_variant text,
  ADD COLUMN IF NOT EXISTS promo_code_id uuid,
  ADD COLUMN IF NOT EXISTS promo_code text,
  ADD COLUMN IF NOT EXISTS discount_amount numeric(10, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS package_id uuid,
  ADD COLUMN IF NOT EXISTS gift_voucher_id uuid,
  ADD COLUMN IF NOT EXISTS recovered_from_hold boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ces_score integer,
  ADD COLUMN IF NOT EXISTS ces_comment text,
  ADD COLUMN IF NOT EXISTS ces_submitted_at timestamptz,
  ADD COLUMN IF NOT EXISTS pre_arrival_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS welcome_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS post_stay_sent_at timestamptz;

ALTER TABLE posts
  ADD COLUMN IF NOT EXISTS meta_title text,
  ADD COLUMN IF NOT EXISTS meta_description text,
  ADD COLUMN IF NOT EXISTS editorial_status editorial_status NOT NULL DEFAULT 'borrador',
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz;

UPDATE posts
SET editorial_status = 'publicado'
WHERE published = true AND editorial_status = 'borrador';

ALTER TABLE reviews
  ADD COLUMN IF NOT EXISTS first_responded_at timestamptz,
  ADD COLUMN IF NOT EXISTS tags jsonb;

ALTER TABLE booking_funnel_events
  ADD COLUMN IF NOT EXISTS first_source text,
  ADD COLUMN IF NOT EXISTS first_medium text,
  ADD COLUMN IF NOT EXISTS first_campaign text,
  ADD COLUMN IF NOT EXISTS ab_variant text,
  ADD COLUMN IF NOT EXISTS ab_slug text;

CREATE TABLE IF NOT EXISTS landing_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  title_en text,
  h1 text NOT NULL,
  h1_en text,
  intro text NOT NULL DEFAULT '',
  intro_en text,
  content text NOT NULL DEFAULT '',
  content_en text,
  image text NOT NULL DEFAULT '/fotos/hero-hostal.jpg',
  meta_title text,
  meta_description text,
  editorial_status editorial_status NOT NULL DEFAULT 'publicado',
  scheduled_at timestamptz,
  published boolean NOT NULL DEFAULT true,
  ab_headline_a text,
  ab_headline_b text,
  is_offer_landing boolean NOT NULL DEFAULT false,
  campaign_slug text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS landing_pages_published_idx
  ON landing_pages (published, is_offer_landing);

CREATE TABLE IF NOT EXISTS promo_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_type discount_type NOT NULL,
  discount_value numeric(10, 2) NOT NULL,
  starts_at date NOT NULL,
  ends_at date NOT NULL,
  max_uses integer,
  uses_count integer NOT NULL DEFAULT 0,
  campaign text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS promo_codes_active_idx
  ON promo_codes (active, starts_at, ends_at);

CREATE TABLE IF NOT EXISTS utm_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  base_path text NOT NULL DEFAULT '/',
  source text NOT NULL,
  medium text NOT NULL,
  campaign text NOT NULL,
  content text,
  full_url text NOT NULL,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS nps_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  score integer,
  improvement text,
  is_detractor_case boolean NOT NULL DEFAULT false,
  case_status text NOT NULL DEFAULT 'abierto',
  case_notes text,
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS nps_responses_res_idx ON nps_responses (reservation_id);
CREATE INDEX IF NOT EXISTS nps_responses_detractor_idx ON nps_responses (is_detractor_case, case_status);

CREATE TABLE IF NOT EXISTS reply_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT 'resena',
  body text NOT NULL,
  approved_by_owner boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_en text,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  description_en text,
  room_type_id uuid NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
  nights integer NOT NULL DEFAULT 2,
  included_products jsonb NOT NULL DEFAULT '[]'::jsonb,
  package_price numeric(10, 2) NOT NULL,
  starts_at date NOT NULL,
  ends_at date NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gift_vouchers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  purchaser_name text NOT NULL,
  purchaser_phone text NOT NULL,
  recipient_name text NOT NULL,
  recipient_email text,
  room_type_id uuid NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
  nights integer NOT NULL DEFAULT 1,
  amount numeric(10, 2) NOT NULL,
  status voucher_status NOT NULL DEFAULT 'pendiente_pago',
  expires_at date NOT NULL,
  proof_mime_type text,
  proof_file_data bytea,
  payer_name text,
  payment_method payment_method,
  redeemed_reservation_id uuid REFERENCES reservations(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  redeemed_at timestamptz
);

CREATE INDEX IF NOT EXISTS gift_vouchers_status_idx
  ON gift_vouchers (status, expires_at);
