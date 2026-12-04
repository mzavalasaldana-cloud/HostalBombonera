-- =============================================================================
-- Migración manual Fase Tienda, Libro de Reclamaciones, Web Dinámica y Embudo
-- Ejecutar en el SQL Editor de Supabase (NO usar db:migrate / db:seed sobre producción).
-- Idempotente: seguro de ejecutar incluso si fase-final.sql ya fue aplicado.
-- =============================================================================

DO $$ BEGIN CREATE TYPE "public"."booking_funnel_step" AS ENUM('busqueda', 'habitacion', 'datos', 'pago', 'confirmada'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "public"."complaint_response_medium" AS ENUM('correo', 'carta'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "public"."complaint_status" AS ENUM('nuevo', 'en_atencion', 'respondido'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "public"."order_channel" AS ENUM('web', 'mostrador', 'whatsapp'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE "public"."order_status" AS ENUM('pendiente', 'preparando', 'entregado', 'cancelado'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. Ampliar complaints (Libro de Reclamaciones en panel)
ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "status" "complaint_status" DEFAULT 'nuevo' NOT NULL;
ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "response_text" text;
ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "responded_at" timestamp with time zone;
ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "response_medium" "complaint_response_medium";
ALTER TABLE "complaints" ADD COLUMN IF NOT EXISTS "responded_by" uuid REFERENCES "users"("id") ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS "complaints_status_idx" ON "complaints" ("status");

-- 2. Ampliar reviews (respuesta pública del propietario)
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "owner_reply" text;
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "owner_replied_at" timestamp with time zone;

-- 3. Bar y Tienda
CREATE TABLE IF NOT EXISTS "product_categories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" text NOT NULL UNIQUE,
  "slug" text NOT NULL UNIQUE,
  "sort_order" integer DEFAULT 0 NOT NULL
);

CREATE TABLE IF NOT EXISTS "products" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "category_id" uuid NOT NULL REFERENCES "product_categories"("id") ON DELETE RESTRICT,
  "name" text NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "description" text DEFAULT '' NOT NULL,
  "price_cents" integer NOT NULL CHECK ("price_cents" >= 0),
  "stock" integer DEFAULT 0 NOT NULL CHECK ("stock" >= 0),
  "min_stock" integer DEFAULT 3 NOT NULL CHECK ("min_stock" >= 0),
  "photo" text DEFAULT '/fotos/hero-hostal.jpg' NOT NULL,
  "is_alcohol" boolean DEFAULT false NOT NULL,
  "is_reservation_extra" boolean DEFAULT false NOT NULL,
  "is_referential_price" boolean DEFAULT true NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "products_category_idx" ON "products" ("category_id");
CREATE INDEX IF NOT EXISTS "products_active_idx" ON "products" ("active");

CREATE TABLE IF NOT EXISTS "orders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "code" text NOT NULL UNIQUE,
  "reservation_id" uuid REFERENCES "reservations"("id") ON DELETE SET NULL,
  "channel" "order_channel" NOT NULL,
  "status" "order_status" DEFAULT 'pendiente' NOT NULL,
  "payment_method" "payment_method",
  "charged_to_room" boolean DEFAULT false NOT NULL,
  "total_cents" integer NOT NULL CHECK ("total_cents" >= 0),
  "notes" text,
  "created_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "orders_status_idx" ON "orders" ("status", "created_at");
CREATE INDEX IF NOT EXISTS "orders_reservation_idx" ON "orders" ("reservation_id");

CREATE TABLE IF NOT EXISTS "order_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "order_id" uuid NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE RESTRICT,
  "product_name" text NOT NULL,
  "quantity" integer NOT NULL CHECK ("quantity" > 0),
  "unit_price_cents" integer NOT NULL CHECK ("unit_price_cents" >= 0),
  "subtotal_cents" integer NOT NULL
);
CREATE INDEX IF NOT EXISTS "order_items_order_idx" ON "order_items" ("order_id");

CREATE TABLE IF NOT EXISTS "stock_movements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "delta" integer NOT NULL,
  "reason" text NOT NULL,
  "order_id" uuid REFERENCES "orders"("id") ON DELETE SET NULL,
  "user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "stock_movements_product_idx" ON "stock_movements" ("product_id", "created_at");

-- 4. Promociones programadas
CREATE TABLE IF NOT EXISTS "promotions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" text NOT NULL,
  "text" text NOT NULL,
  "image" text DEFAULT '/fotos/hero-hostal.jpg' NOT NULL,
  "link" text DEFAULT '/reservar' NOT NULL,
  "starts_at" date NOT NULL,
  "ends_at" date NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "promotions_ends_after_starts" CHECK ("ends_at" >= "starts_at")
);
CREATE INDEX IF NOT EXISTS "promotions_active_dates_idx" ON "promotions" ("active", "starts_at", "ends_at");

-- 5. Embudo propio de reserva (sin datos personales)
CREATE TABLE IF NOT EXISTS "booking_funnel_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "session_id" text NOT NULL,
  "step" "booking_funnel_step" NOT NULL,
  "channel" "channel" DEFAULT 'web' NOT NULL,
  "utm_source" text,
  "utm_medium" text,
  "utm_campaign" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "booking_funnel_step_created_idx" ON "booking_funnel_events" ("step", "created_at");
CREATE INDEX IF NOT EXISTS "booking_funnel_session_idx" ON "booking_funnel_events" ("session_id");

-- 6. Categorías y 15 productos de ejemplo (precios referenciales)
INSERT INTO "product_categories" ("name", "slug", "sort_order")
VALUES
  ('Bar', 'bar', 1),
  ('Snacks y comida', 'snacks-y-comida', 2),
  ('Aseo y limpieza', 'aseo-y-limpieza', 3)
ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "products" ("category_id", "name", "slug", "description", "price_cents", "stock", "min_stock", "photo", "is_alcohol", "is_reservation_extra", "is_referential_price", "active")
SELECT c.id, v.name, v.slug, v.description, v.price_cents, v.stock, v.min_stock, v.photo, v.is_alcohol, v.is_reservation_extra, true, true
FROM (
  VALUES
    ('bar', 'Cerveza Pilsen Callao 355 ml', 'cerveza-pilsen-355', 'Lata fría de cerveza clásica peruana (precio referencial).', 800, 24, 6, '/fotos/hero-hostal.jpg', true, false),
    ('bar', 'Cerveza Cusqueña Dorada 310 ml', 'cerveza-cusquena-310', 'Botella helada de cerveza premium (precio referencial).', 1000, 18, 6, '/fotos/hero-hostal.jpg', true, false),
    ('bar', 'Vino tinto semiseco 750 ml', 'vino-tinto-750', 'Botella ideal para compartir en habitación matrimonial (precio referencial).', 3500, 6, 2, '/fotos/matrimonial-1.jpg', true, true),
    ('bar', 'Agua mineral sin gas 625 ml', 'agua-mineral-625', 'Botella de agua purificada bien fría (precio referencial).', 300, 36, 10, '/fotos/hero-hostal.jpg', false, false),
    ('bar', 'Gaseosa Inca Kola 500 ml', 'gaseosa-inca-kola-500', 'Bebida gaseosa personal helada (precio referencial).', 450, 24, 8, '/fotos/hero-hostal.jpg', false, false),
    ('snacks-y-comida', 'Pack de bienvenida (2 aguas + 2 snacks)', 'pack-bienvenida', 'Listo en tu habitación al momento del check-in (precio referencial).', 1200, 15, 3, '/fotos/matrimonial-2.jpg', false, true),
    ('snacks-y-comida', 'Desayuno norteño ligero', 'desayuno-norteno-ligero', 'Café pasado, jugo del día y sándwich caliente (precio referencial).', 1500, 12, 3, '/fotos/recepcion.jpg', false, true),
    ('snacks-y-comida', 'Papas fritas Lays clásicas 42 g', 'papas-lays-42g', 'Snack salado crocante en bolsa individual (precio referencial).', 350, 20, 5, '/fotos/doble-1.jpg', false, false),
    ('snacks-y-comida', 'Galletas Oreo paquete', 'galletas-oreo', 'Paquete personal de galletas rellenas (precio referencial).', 300, 20, 5, '/fotos/doble-1.jpg', false, false),
    ('snacks-y-comida', 'Maní salado 50 g', 'mani-salado-50g', 'Snack de maní tostado con sal (precio referencial).', 300, 18, 5, '/fotos/doble-2.jpg', false, false),
    ('snacks-y-comida', 'Sándwich mixto caliente', 'sandwich-mixto', 'Pan de molde con jamón y queso a la plancha (precio referencial).', 900, 10, 2, '/fotos/recepcion.jpg', false, false),
    ('aseo-y-limpieza', 'Kit dental (cepillo + pasta)', 'kit-dental', 'Cepillo de dientes individual con pasta dental (precio referencial).', 500, 25, 6, '/fotos/matrimonial-1.jpg', false, true),
    ('aseo-y-limpieza', 'Rasuradora desechable doble hoja', 'rasuradora-doble-hoja', 'Máquina de afeitar personal sellada (precio referencial).', 400, 20, 5, '/fotos/matrimonial-2.jpg', false, false),
    ('aseo-y-limpieza', 'Shampoo sachet 2 en 1', 'shampoo-sachet', 'Sachet individual de shampoo y acondicionador (precio referencial).', 250, 30, 8, '/fotos/doble-2.jpg', false, false),
    ('aseo-y-limpieza', 'Desodorante en sobre', 'desodorante-sobre', 'Presentación individual práctica para viaje (precio referencial).', 350, 16, 4, '/fotos/doble-2.jpg', false, false)
) AS v(cat_slug, name, slug, description, price_cents, stock, min_stock, photo, is_alcohol, is_reservation_extra)
JOIN "product_categories" c ON c.slug = v.cat_slug
ON CONFLICT ("slug") DO NOTHING;

-- 7. Ajustes por defecto (horario bar, feriados Perú, variantes de campaña)
INSERT INTO "settings" ("key", "value")
VALUES
  ('bar_schedule', '{"openTime":"08:00","closeTime":"23:00","enabled":true}'::jsonb),
  ('national_holidays', '["2026-01-01","2026-04-02","2026-04-03","2026-05-01","2026-06-07","2026-06-29","2026-07-23","2026-07-28","2026-07-29","2026-08-06","2026-08-30","2026-10-08","2026-11-01","2026-12-08","2026-12-09","2026-12-25"]'::jsonb),
  ('campaign_variants', '{"cochera":{"title":"Viaja tranquilo: cochera gratis en el centro de Chepén","subtitle":"Estaciona dentro del hostal sin costo adicional, a pasos de la Plaza de Armas.","image":"/fotos/cochera.jpg"},"fiestas":{"title":"Vive las fiestas de Chepén descansando en el centro","subtitle":"Reserva directo sin comisiones y asegura tu habitación con recepción 24 h.","image":"/fotos/recepcion.jpg"},"parejas":{"title":"Escapada en pareja en el centro de Chepén","subtitle":"Habitaciones matrimoniales desde S/ 50,00 con TV con Netflix y agua caliente.","image":"/fotos/matrimonial-1.jpg"}}'::jsonb)
ON CONFLICT ("key") DO NOTHING;
