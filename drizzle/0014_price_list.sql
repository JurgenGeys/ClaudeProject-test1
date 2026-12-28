CREATE TYPE "public"."price_item_kind" AS ENUM('labour', 'material');--> statement-breakpoint
CREATE TYPE "public"."unit" AS ENUM('hour', 'piece', 'meter', 'kilogram');--> statement-breakpoint
CREATE TABLE "price_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "price_item_kind" NOT NULL,
	"description" text NOT NULL,
	"unit" "unit" NOT NULL,
	"article_code" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_items_labour_per_hour" CHECK (("price_items"."kind" = 'labour') = ("price_items"."unit" = 'hour')),
	CONSTRAINT "price_items_created_by_required" CHECK ("price_items"."kind" = 'labour' or "price_items"."created_by" is not null),
	CONSTRAINT "price_items_description_length" CHECK (char_length("price_items"."description") between 1 and 200),
	CONSTRAINT "price_items_article_code_length" CHECK ("price_items"."article_code" is null or char_length("price_items"."article_code") between 1 and 50)
);
--> statement-breakpoint
ALTER TABLE "price_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "price_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"price_item_id" uuid NOT NULL,
	"valid_from" date NOT NULL,
	"unit_price_cents" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	CONSTRAINT "price_versions_unit_price_range" CHECK ("price_versions"."unit_price_cents" between 0 and 1000000)
);
--> statement-breakpoint
ALTER TABLE "price_versions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "price_items" ADD CONSTRAINT "price_items_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_versions" ADD CONSTRAINT "price_versions_price_item_id_price_items_id_fk" FOREIGN KEY ("price_item_id") REFERENCES "public"."price_items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_versions" ADD CONSTRAINT "price_versions_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "price_items_single_labour_idx" ON "price_items" USING btree ("kind") WHERE "price_items"."kind" = 'labour';--> statement-breakpoint
CREATE INDEX "price_versions_item_valid_from_idx" ON "price_versions" USING btree ("price_item_id","valid_from" DESC NULLS LAST,"created_at" DESC NULLS LAST);
--> statement-breakpoint
-- The rest of this migration is written by hand: drizzle-kit generates no triggers and no rows.
-- It only adds (BT-F02): nothing is removed or renamed.
-- The one hourly rate item (design facturatie, "Regels in de database"). It has no price yet and no
-- author: there may not be any user when the migration runs.
INSERT INTO "public"."price_items" ("kind", "description", "unit") VALUES ('labour', 'Arbeid', 'hour');
--> statement-breakpoint
-- ADR-0003: `price_items.updated_at` is the version of an item, like `customers.updated_at` (0010).
CREATE FUNCTION "public"."price_items_set_updated_at"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
	NEW.updated_at := greatest(clock_timestamp(), OLD.updated_at + interval '1 microsecond');
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "price_items_set_updated_at"
BEFORE UPDATE ON "public"."price_items"
FOR EACH ROW EXECUTE FUNCTION "public"."price_items_set_updated_at"();
--> statement-breakpoint
-- The unit of an item is fixed: tasks refer to the item, so "2 stuks" must never become "2 meter".
CREATE FUNCTION "public"."price_items_guard_unit"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
	RAISE EXCEPTION 'the unit of a price item cannot change'
		USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "price_items_guard_unit"
BEFORE UPDATE ON "public"."price_items"
FOR EACH ROW WHEN (NEW.unit IS DISTINCT FROM OLD.unit)
EXECUTE FUNCTION "public"."price_items_guard_unit"();
--> statement-breakpoint
-- `price_versions` is append-only (US-62 AC-4, A86), like `audit_events` (0009) but without a
-- clean-up floor: prices are never removed. Same limit: it protects against mistakes in the code,
-- not against somebody with access to the database.
CREATE FUNCTION "public"."price_versions_guard"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
	RAISE EXCEPTION 'price_versions is append-only: % is not allowed', TG_OP
		USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "price_versions_guard_row"
BEFORE UPDATE OR DELETE ON "public"."price_versions"
FOR EACH ROW EXECUTE FUNCTION "public"."price_versions_guard"();
--> statement-breakpoint
CREATE TRIGGER "price_versions_guard_truncate"
BEFORE TRUNCATE ON "public"."price_versions"
FOR EACH STATEMENT EXECUTE FUNCTION "public"."price_versions_guard"();
