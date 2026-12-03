CREATE TYPE "public"."benefit_type" AS ENUM('noche_descuento');--> statement-breakpoint
CREATE TYPE "public"."channel" AS ENUM('web', 'whatsapp', 'recepcion', 'telefono', 'facebook', 'instagram', 'tiktok', 'google', 'booking', 'otro');--> statement-breakpoint
CREATE TYPE "public"."consent_medium" AS ENUM('web', 'whatsapp', 'recepcion');--> statement-breakpoint
CREATE TYPE "public"."consent_purpose" AS ENUM('reserva', 'promociones');--> statement-breakpoint
CREATE TYPE "public"."doc_type" AS ENUM('DNI', 'CE', 'PAS');--> statement-breakpoint
CREATE TYPE "public"."guest_segment" AS ENUM('pareja', 'trabajo', 'familia', 'turismo', 'otro');--> statement-breakpoint
CREATE TYPE "public"."invoice_type" AS ENUM('boleta', 'factura');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('yape', 'plin', 'tarjeta', 'efectivo', 'transferencia');--> statement-breakpoint
CREATE TYPE "public"."reservation_status" AS ENUM('pendiente_pago', 'confirmada', 'en_casa', 'finalizada', 'cancelada', 'no_show');--> statement-breakpoint
CREATE TYPE "public"."room_status" AS ENUM('disponible', 'ocupada', 'limpieza', 'mantenimiento');--> statement-breakpoint
CREATE TYPE "public"."room_type_code" AS ENUM('MAT', 'DOB');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('propietario', 'recepcion');--> statement-breakpoint
CREATE TYPE "public"."wa_direction" AS ENUM('in', 'out');--> statement-breakpoint
CREATE TYPE "public"."wa_sender" AS ENUM('cliente', 'bot', 'recepcion');--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text,
	"detail" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "benefits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guest_id" uuid NOT NULL,
	"type" "benefit_type" DEFAULT 'noche_descuento' NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"used_at" timestamp with time zone,
	"reservation_id" uuid
);
--> statement-breakpoint
CREATE TABLE "consents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"guest_id" uuid NOT NULL,
	"purpose" "consent_purpose" NOT NULL,
	"granted" boolean NOT NULL,
	"medium" "consent_medium" NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "guests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"phone" text,
	"email" text,
	"doc_type" "doc_type",
	"doc_number" text,
	"segment" "guest_segment" DEFAULT 'otro' NOT NULL,
	"source_channel" "channel" DEFAULT 'web' NOT NULL,
	"stays_count" integer DEFAULT 0 NOT NULL,
	"is_frequent" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guests_stays_count_non_negative" CHECK ("guests"."stays_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reservation_id" uuid NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"method" "payment_method" NOT NULL,
	"reference" text,
	"verified_by" uuid,
	"paid_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_amount_positive" CHECK ("payments"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"guest_id" uuid NOT NULL,
	"room_id" uuid NOT NULL,
	"room_type_id" uuid NOT NULL,
	"check_in" date NOT NULL,
	"check_out" date NOT NULL,
	"nights" integer GENERATED ALWAYS AS (("check_out" - "check_in")) STORED NOT NULL,
	"adults" integer DEFAULT 1 NOT NULL,
	"children" integer DEFAULT 0 NOT NULL,
	"total" numeric(10, 2) NOT NULL,
	"deposit" numeric(10, 2) DEFAULT '0.00' NOT NULL,
	"paid" numeric(10, 2) DEFAULT '0.00' NOT NULL,
	"status" "reservation_status" DEFAULT 'pendiente_pago' NOT NULL,
	"channel" "channel" DEFAULT 'web' NOT NULL,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"invoice_type" "invoice_type" DEFAULT 'boleta' NOT NULL,
	"ruc" text,
	"arrival_time" text,
	"notes" text,
	"hold_expires_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"checked_in_at" timestamp with time zone,
	"checked_out_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	CONSTRAINT "reservations_code_unique" UNIQUE("code"),
	CONSTRAINT "reservations_check_out_after_check_in" CHECK ("reservations"."check_out" > "reservations"."check_in"),
	CONSTRAINT "reservations_adults_positive" CHECK ("reservations"."adults" >= 1),
	CONSTRAINT "reservations_children_non_negative" CHECK ("reservations"."children" >= 0),
	CONSTRAINT "reservations_amounts_non_negative" CHECK ("reservations"."total" >= 0 AND "reservations"."deposit" >= 0 AND "reservations"."paid" >= 0)
);
--> statement-breakpoint
CREATE TABLE "room_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" "room_type_code" NOT NULL,
	"name" text NOT NULL,
	"capacity" integer NOT NULL,
	"base_price" numeric(10, 2) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"amenities" text[] DEFAULT '{}'::text[] NOT NULL,
	"photos" text[] DEFAULT '{}'::text[] NOT NULL,
	CONSTRAINT "room_types_code_unique" UNIQUE("code"),
	CONSTRAINT "room_types_capacity_positive" CHECK ("room_types"."capacity" > 0),
	CONSTRAINT "room_types_base_price_non_negative" CHECK ("room_types"."base_price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" text NOT NULL,
	"floor" integer NOT NULL,
	"room_type_id" uuid NOT NULL,
	"status" "room_status" DEFAULT 'disponible' NOT NULL,
	"notes" text,
	CONSTRAINT "rooms_number_unique" UNIQUE("number"),
	CONSTRAINT "rooms_floor_positive" CHECK ("rooms"."floor" >= 1)
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "user_role" NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "wa_conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phone" text NOT NULL,
	"guest_id" uuid,
	"state" text DEFAULT 'MENU' NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"handoff" boolean DEFAULT false NOT NULL,
	"unknown_count" integer DEFAULT 0 NOT NULL,
	"last_message_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wa_conversations_phone_unique" UNIQUE("phone")
);
--> statement-breakpoint
CREATE TABLE "wa_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"wa_message_id" text,
	"direction" "wa_direction" NOT NULL,
	"body" text NOT NULL,
	"sender" "wa_sender" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wa_messages_wa_message_id_unique" UNIQUE("wa_message_id")
);
--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "benefits" ADD CONSTRAINT "benefits_guest_id_guests_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "benefits" ADD CONSTRAINT "benefits_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consents" ADD CONSTRAINT "consents_guest_id_guests_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_verified_by_users_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_guest_id_guests_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_room_type_id_room_types_id_fk" FOREIGN KEY ("room_type_id") REFERENCES "public"."room_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_room_type_id_room_types_id_fk" FOREIGN KEY ("room_type_id") REFERENCES "public"."room_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wa_conversations" ADD CONSTRAINT "wa_conversations_guest_id_guests_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."guests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wa_messages" ADD CONSTRAINT "wa_messages_conversation_id_wa_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."wa_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_log_entity_idx" ON "audit_log" USING btree ("entity","entity_id");--> statement-breakpoint
CREATE INDEX "audit_log_created_at_idx" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "benefits_guest_idx" ON "benefits" USING btree ("guest_id");--> statement-breakpoint
CREATE INDEX "consents_guest_purpose_idx" ON "consents" USING btree ("guest_id","purpose");--> statement-breakpoint
CREATE UNIQUE INDEX "guests_phone_unique_idx" ON "guests" USING btree ("phone") WHERE "guests"."phone" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "guests_segment_idx" ON "guests" USING btree ("segment");--> statement-breakpoint
CREATE INDEX "guests_frequent_idx" ON "guests" USING btree ("is_frequent");--> statement-breakpoint
CREATE INDEX "payments_reservation_idx" ON "payments" USING btree ("reservation_id");--> statement-breakpoint
CREATE INDEX "payments_paid_at_idx" ON "payments" USING btree ("paid_at");--> statement-breakpoint
CREATE INDEX "reservations_dates_idx" ON "reservations" USING btree ("check_in","check_out");--> statement-breakpoint
CREATE INDEX "reservations_status_idx" ON "reservations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "reservations_room_idx" ON "reservations" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "reservations_guest_idx" ON "reservations" USING btree ("guest_id");--> statement-breakpoint
CREATE INDEX "reservations_channel_idx" ON "reservations" USING btree ("channel");--> statement-breakpoint
CREATE INDEX "reservations_hold_expires_idx" ON "reservations" USING btree ("hold_expires_at");--> statement-breakpoint
CREATE INDEX "rooms_room_type_idx" ON "rooms" USING btree ("room_type_id");--> statement-breakpoint
CREATE INDEX "rooms_status_idx" ON "rooms" USING btree ("status");--> statement-breakpoint
CREATE INDEX "wa_conversations_handoff_idx" ON "wa_conversations" USING btree ("handoff","last_message_at");--> statement-breakpoint
CREATE INDEX "wa_messages_conversation_created_idx" ON "wa_messages" USING btree ("conversation_id","created_at");