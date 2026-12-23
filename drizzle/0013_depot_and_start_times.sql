CREATE TABLE "depot" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"street" text NOT NULL,
	"postal_code" text NOT NULL,
	"city" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "depot_single_row" CHECK ("depot"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "depot" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "technician_day_starts" (
	"technician_id" uuid NOT NULL,
	"day" date NOT NULL,
	"start_time" time NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid NOT NULL,
	CONSTRAINT "technician_day_starts_technician_id_day_pk" PRIMARY KEY("technician_id","day"),
	CONSTRAINT "technician_day_starts_start_time_quarter" CHECK (extract(epoch from "technician_day_starts"."start_time") % 900 = 0)
);
--> statement-breakpoint
ALTER TABLE "technician_day_starts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "default_start_time" time;--> statement-breakpoint
ALTER TABLE "depot" ADD CONSTRAINT "depot_updated_by_profiles_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "technician_day_starts" ADD CONSTRAINT "technician_day_starts_technician_id_profiles_id_fk" FOREIGN KEY ("technician_id") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "technician_day_starts" ADD CONSTRAINT "technician_day_starts_updated_by_profiles_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "technician_day_starts_day_idx" ON "technician_day_starts" USING btree ("day");--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_default_start_time_technician_only" CHECK ("profiles"."role" = 'technician' or "profiles"."default_start_time" is null);--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_default_start_time_quarter" CHECK (extract(epoch from "profiles"."default_start_time") % 900 = 0);
--> statement-breakpoint
-- ADR-0003: `depot.updated_at` is the version of the depot (the form of B9 compares it), like
-- `customers.updated_at` (0010). Written by hand: drizzle-kit generates no triggers.
CREATE FUNCTION "public"."depot_set_updated_at"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
	NEW.updated_at := greatest(clock_timestamp(), OLD.updated_at + interval '1 microsecond');
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "depot_set_updated_at"
BEFORE UPDATE ON "public"."depot"
FOR EACH ROW EXECUTE FUNCTION "public"."depot_set_updated_at"();
