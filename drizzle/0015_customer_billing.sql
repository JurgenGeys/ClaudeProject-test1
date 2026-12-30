CREATE TYPE "public"."customer_kind" AS ENUM('private', 'business');--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "customer_kind" "customer_kind";--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "enterprise_number" text;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "billing_street" text;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "billing_postal_code" text;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "billing_city" text;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "package_customer_number" text;--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_enterprise_number_valid" CHECK ("customers"."enterprise_number" is null or ("customers"."customer_kind" is not distinct from 'business' and "customers"."enterprise_number" ~ '^[01][0-9]{9}$'));--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_billing_address_complete" CHECK (num_nulls("customers"."billing_street", "customers"."billing_postal_code", "customers"."billing_city") in (0, 3));--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_billing_postal_code_valid" CHECK ("customers"."billing_postal_code" ~ '^[0-9]{4}$');--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_package_customer_number_length" CHECK (char_length("customers"."package_customer_number") <= 50);