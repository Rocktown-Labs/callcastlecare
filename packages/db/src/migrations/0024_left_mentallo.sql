ALTER TYPE "public"."checkout_item_kind" ADD VALUE 'pressure_washing';--> statement-breakpoint
ALTER TYPE "public"."media_type" ADD VALUE 'pressure_washing_intake';--> statement-breakpoint
ALTER TYPE "public"."media_type" ADD VALUE 'pressure_washing_before';--> statement-breakpoint
ALTER TYPE "public"."media_type" ADD VALUE 'pressure_washing_after';--> statement-breakpoint
ALTER TYPE "public"."pricing_tier" ADD VALUE 'custom';--> statement-breakpoint
ALTER TYPE "public"."service_type" ADD VALUE 'pressure_washing';--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "balance_paid_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "balance_status" text DEFAULT 'paid' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "deposit_paid_cents" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_option" text DEFAULT 'deposit_invoice' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "remaining_balance_cents" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "service_details_json" jsonb;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "stripe_balance_invoice_id" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "stripe_balance_invoice_url" text;