CREATE TYPE "public"."complaint_type" AS ENUM('reclamo', 'queja');--> statement-breakpoint
CREATE TABLE "complaints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"type" "complaint_type" NOT NULL,
	"consumer_name" text NOT NULL,
	"doc_type" "doc_type" NOT NULL,
	"doc_number" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"address" text,
	"incident_date" date NOT NULL,
	"service_detail" text NOT NULL,
	"description" text NOT NULL,
	"request" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "complaints_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE INDEX "complaints_created_at_idx" ON "complaints" USING btree ("created_at");