-- =============================================================================
-- Migración manual Fase Pagos, Comprobantes Obligatorios, Facturación PDF e i18n
-- Ejecutar en el SQL Editor de Supabase (NO usar db:migrate / db:seed sobre producción).
-- Idempotente: seguro de ejecutar en la BD de producción existente.
-- =============================================================================

-- 1. Ampliar reservation_status con pago_observado
ALTER TYPE "public"."reservation_status" ADD VALUE IF NOT EXISTS 'pago_observado';

-- 2. Nuevos enums
DO $$ BEGIN CREATE TYPE "public"."payment_proof_status" AS ENUM('pendiente', 'confirmado', 'observado'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "public"."invoice_status" AS ENUM('emitido', 'anulado'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. Ampliar reservations (observación de pago y datos de boleta/factura)
ALTER TABLE "reservations" ADD COLUMN IF NOT EXISTS "payment_observation" text;
ALTER TABLE "reservations" ADD COLUMN IF NOT EXISTS "invoice_dni" text;
ALTER TABLE "reservations" ADD COLUMN IF NOT EXISTS "invoice_business_name" text;
ALTER TABLE "reservations" ADD COLUMN IF NOT EXISTS "invoice_address" text;

-- 4. Ampliar payments (confirmado por propietario, POS tarjeta y vuelto efectivo)
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "confirmed_by_owner" boolean DEFAULT false NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "pos_brand" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "pos_last4" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "pos_voucher" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "cash_received" numeric(10, 2);
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "cash_change" numeric(10, 2);

-- 5. Tabla payment_proofs (captura obligatoria en bytea; se purga a los 90 días por cron)
CREATE TABLE IF NOT EXISTS "payment_proofs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "reservation_id" uuid NOT NULL REFERENCES "reservations"("id") ON DELETE CASCADE,
  "declared_amount" numeric(10, 2) NOT NULL CHECK ("declared_amount" > 0),
  "method" "payment_method" NOT NULL,
  "payer_name" text NOT NULL,
  "operation_number" text,
  "payment_time" text NOT NULL,
  "file_data" bytea,
  "file_mime_type" text NOT NULL,
  "file_size_bytes" integer NOT NULL,
  "status" "payment_proof_status" DEFAULT 'pendiente' NOT NULL,
  "observation_reason" text,
  "reviewed_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "payment_proofs_reservation_idx" ON "payment_proofs" ("reservation_id");
CREATE INDEX IF NOT EXISTS "payment_proofs_status_created_idx" ON "payment_proofs" ("status", "created_at");

-- 6. Tabla invoices (boletas BS01 y facturas FS01 simuladas)
CREATE TABLE IF NOT EXISTS "invoices" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "reservation_id" uuid NOT NULL REFERENCES "reservations"("id") ON DELETE RESTRICT,
  "payment_id" uuid NOT NULL REFERENCES "payments"("id") ON DELETE RESTRICT,
  "type" "invoice_type" NOT NULL,
  "series" text NOT NULL,
  "correlative" integer NOT NULL,
  "full_number" text NOT NULL UNIQUE,
  "issued_at" timestamp with time zone DEFAULT now() NOT NULL,
  "customer_name" text NOT NULL,
  "customer_doc_type" text NOT NULL,
  "customer_doc_number" text NOT NULL,
  "customer_address" text,
  "items" jsonb NOT NULL,
  "subtotal" numeric(10, 2) NOT NULL,
  "igv" numeric(10, 2) NOT NULL,
  "total" numeric(10, 2) NOT NULL,
  "total_in_words" text NOT NULL,
  "payment_method" "payment_method" NOT NULL,
  "status" "invoice_status" DEFAULT 'emitido' NOT NULL,
  "void_reason" text,
  "voided_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "voided_at" timestamp with time zone
);
CREATE INDEX IF NOT EXISTS "invoices_reservation_idx" ON "invoices" ("reservation_id");
CREATE INDEX IF NOT EXISTS "invoices_payment_idx" ON "invoices" ("payment_id");
CREATE UNIQUE INDEX IF NOT EXISTS "invoices_series_correlative_uidx" ON "invoices" ("series", "correlative");

-- 7. Campos opcionales en inglés (posts, products, promotions)
ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "title_en" text;
ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "summary_en" text;
ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "content_en" text;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "name_en" text;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "description_en" text;
ALTER TABLE "promotions" ADD COLUMN IF NOT EXISTS "title_en" text;
ALTER TABLE "promotions" ADD COLUMN IF NOT EXISTS "text_en" text;

-- 8. Ajustes de pagos por defecto
INSERT INTO "settings" ("key", "value")
VALUES (
  'payment_settings',
  '{"cancellationPolicy":"Política de cancelación por confirmar con el propietario","unpaidCutoffTime":"18:00","ownerWhatsapp":"","depositNights":1}'::jsonb
)
ON CONFLICT ("key") DO NOTHING;
