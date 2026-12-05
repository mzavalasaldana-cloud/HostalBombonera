CREATE TYPE "public"."discount_type" AS ENUM('percent', 'fixed');--> statement-breakpoint
CREATE TYPE "public"."editorial_status" AS ENUM('borrador', 'en_revision', 'publicado');--> statement-breakpoint
CREATE TYPE "public"."voucher_status" AS ENUM('pendiente_pago', 'activo', 'canjeado', 'anulado', 'vencido');--> statement-breakpoint
ALTER TYPE "public"."user_role" ADD VALUE 'marketing';--> statement-breakpoint
CREATE TABLE "gift_vouchers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"purchaser_name" text NOT NULL,
	"purchaser_phone" text NOT NULL,
	"recipient_name" text NOT NULL,
	"recipient_email" text,
	"room_type_id" uuid NOT NULL,
	"nights" integer DEFAULT 1 NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"status" "voucher_status" DEFAULT 'pendiente_pago' NOT NULL,
	"expires_at" date NOT NULL,
	"proof_mime_type" text,
	"proof_file_data" "bytea",
	"payer_name" text,
	"payment_method" "payment_method",
	"redeemed_reservation_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"paid_at" timestamp with time zone,
	"redeemed_at" timestamp with time zone,
	CONSTRAINT "gift_vouchers_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "landing_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"title_en" text,
	"h1" text NOT NULL,
	"h1_en" text,
	"intro" text DEFAULT '' NOT NULL,
	"intro_en" text,
	"content" text DEFAULT '' NOT NULL,
	"content_en" text,
	"image" text DEFAULT '/fotos/hero-hostal.jpg' NOT NULL,
	"meta_title" text,
	"meta_description" text,
	"editorial_status" "editorial_status" DEFAULT 'publicado' NOT NULL,
	"scheduled_at" timestamp with time zone,
	"published" boolean DEFAULT true NOT NULL,
	"ab_headline_a" text,
	"ab_headline_b" text,
	"is_offer_landing" boolean DEFAULT false NOT NULL,
	"campaign_slug" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "landing_pages_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "nps_responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reservation_id" uuid NOT NULL,
	"token" text NOT NULL,
	"score" integer,
	"improvement" text,
	"is_detractor_case" boolean DEFAULT false NOT NULL,
	"case_status" text DEFAULT 'abierto' NOT NULL,
	"case_notes" text,
	"responded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "nps_responses_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"name_en" text,
	"slug" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"description_en" text,
	"room_type_id" uuid NOT NULL,
	"nights" integer DEFAULT 2 NOT NULL,
	"included_products" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"package_price" numeric(10, 2) NOT NULL,
	"starts_at" date NOT NULL,
	"ends_at" date NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "packages_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "promo_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"discount_type" "discount_type" NOT NULL,
	"discount_value" numeric(10, 2) NOT NULL,
	"starts_at" date NOT NULL,
	"ends_at" date NOT NULL,
	"max_uses" integer,
	"uses_count" integer DEFAULT 0 NOT NULL,
	"campaign" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "promo_codes_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "reply_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'resena' NOT NULL,
	"body" text NOT NULL,
	"approved_by_owner" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "utm_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"base_path" text DEFAULT '/' NOT NULL,
	"source" text NOT NULL,
	"medium" text NOT NULL,
	"campaign" text NOT NULL,
	"content" text,
	"full_url" text NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "photo" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "booking_funnel_events" ADD COLUMN "first_source" text;--> statement-breakpoint
ALTER TABLE "booking_funnel_events" ADD COLUMN "first_medium" text;--> statement-breakpoint
ALTER TABLE "booking_funnel_events" ADD COLUMN "first_campaign" text;--> statement-breakpoint
ALTER TABLE "booking_funnel_events" ADD COLUMN "ab_variant" text;--> statement-breakpoint
ALTER TABLE "booking_funnel_events" ADD COLUMN "ab_slug" text;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "meta_title" text;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "meta_description" text;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "editorial_status" "editorial_status" DEFAULT 'borrador' NOT NULL;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "scheduled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "photo_data" "bytea";--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "photo_mime_type" text;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "first_utm_json" jsonb;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "ab_variant" text;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "promo_code_id" uuid;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "promo_code" text;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "discount_amount" numeric(10, 2) DEFAULT '0.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "package_id" uuid;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "gift_voucher_id" uuid;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "recovered_from_hold" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "ces_score" integer;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "ces_comment" text;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "ces_submitted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "pre_arrival_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "welcome_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "post_stay_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "first_responded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "tags" jsonb;--> statement-breakpoint
ALTER TABLE "gift_vouchers" ADD CONSTRAINT "gift_vouchers_room_type_id_room_types_id_fk" FOREIGN KEY ("room_type_id") REFERENCES "public"."room_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gift_vouchers" ADD CONSTRAINT "gift_vouchers_redeemed_reservation_id_reservations_id_fk" FOREIGN KEY ("redeemed_reservation_id") REFERENCES "public"."reservations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nps_responses" ADD CONSTRAINT "nps_responses_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "packages" ADD CONSTRAINT "packages_room_type_id_room_types_id_fk" FOREIGN KEY ("room_type_id") REFERENCES "public"."room_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "utm_links" ADD CONSTRAINT "utm_links_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gift_vouchers_status_idx" ON "gift_vouchers" USING btree ("status","expires_at");--> statement-breakpoint
CREATE INDEX "landing_pages_published_idx" ON "landing_pages" USING btree ("published","is_offer_landing");--> statement-breakpoint
CREATE INDEX "nps_responses_res_idx" ON "nps_responses" USING btree ("reservation_id");--> statement-breakpoint
CREATE INDEX "nps_responses_detractor_idx" ON "nps_responses" USING btree ("is_detractor_case","case_status");--> statement-breakpoint
CREATE INDEX "promo_codes_active_idx" ON "promo_codes" USING btree ("active","starts_at","ends_at");