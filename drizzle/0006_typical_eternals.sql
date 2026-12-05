CREATE TYPE "public"."invoice_status" AS ENUM('emitido', 'anulado');--> statement-breakpoint
CREATE TYPE "public"."payment_proof_status" AS ENUM('pendiente', 'confirmado', 'observado');--> statement-breakpoint
ALTER TYPE "public"."reservation_status" ADD VALUE 'pago_observado' BEFORE 'confirmada';--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reservation_id" uuid NOT NULL,
	"payment_id" uuid NOT NULL,
	"type" "invoice_type" NOT NULL,
	"series" text NOT NULL,
	"correlative" integer NOT NULL,
	"full_number" text NOT NULL,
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
	"voided_by" uuid,
	"voided_at" timestamp with time zone,
	CONSTRAINT "invoices_full_number_unique" UNIQUE("full_number")
);
--> statement-breakpoint
CREATE TABLE "payment_proofs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reservation_id" uuid NOT NULL,
	"declared_amount" numeric(10, 2) NOT NULL,
	"method" "payment_method" NOT NULL,
	"payer_name" text NOT NULL,
	"operation_number" text,
	"payment_time" text NOT NULL,
	"file_data" "bytea",
	"file_mime_type" text NOT NULL,
	"file_size_bytes" integer NOT NULL,
	"status" "payment_proof_status" DEFAULT 'pendiente' NOT NULL,
	"observation_reason" text,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_proofs_amount_positive" CHECK ("payment_proofs"."declared_amount" > 0)
);
--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "confirmed_by_owner" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "pos_brand" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "pos_last4" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "pos_voucher" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "cash_received" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "cash_change" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "title_en" text;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "summary_en" text;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "content_en" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "name_en" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "description_en" text;--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "title_en" text;--> statement-breakpoint
ALTER TABLE "promotions" ADD COLUMN "text_en" text;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "payment_observation" text;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "invoice_dni" text;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "invoice_business_name" text;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "invoice_address" text;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_voided_by_users_id_fk" FOREIGN KEY ("voided_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_proofs" ADD CONSTRAINT "payment_proofs_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_proofs" ADD CONSTRAINT "payment_proofs_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "invoices_reservation_idx" ON "invoices" USING btree ("reservation_id");--> statement-breakpoint
CREATE INDEX "invoices_payment_idx" ON "invoices" USING btree ("payment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "invoices_series_correlative_uidx" ON "invoices" USING btree ("series","correlative");--> statement-breakpoint
CREATE INDEX "payment_proofs_reservation_idx" ON "payment_proofs" USING btree ("reservation_id");--> statement-breakpoint
CREATE INDEX "payment_proofs_status_created_idx" ON "payment_proofs" USING btree ("status","created_at");