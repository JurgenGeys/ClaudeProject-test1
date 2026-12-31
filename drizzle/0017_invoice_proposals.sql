CREATE TYPE "public"."line_kind" AS ENUM('labour', 'material', 'extra');--> statement-breakpoint
CREATE TYPE "public"."price_source" AS ENUM('list', 'manual', 'free', 'missing');--> statement-breakpoint
CREATE TYPE "public"."proposal_event" AS ENUM('created', 'recalculated', 'line_added', 'line_changed', 'line_removed', 'line_restored', 'approved', 'reverted_to_concept', 'delivered', 'confirmed_invoiced', 'returned_after_delivery', 'credited', 'not_invoiced', 'replaced', 'deleted');--> statement-breakpoint
CREATE TYPE "public"."proposal_status" AS ENUM('concept', 'approved', 'delivered', 'invoiced', 'credited', 'not_invoiced', 'replaced', 'deleted');--> statement-breakpoint
CREATE TYPE "public"."run_outcome" AS ENUM('running', 'succeeded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."run_trigger" AS ENUM('schedule', 'manual');--> statement-breakpoint
CREATE TABLE "invoice_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"kind" "line_kind" NOT NULL,
	"task_id" uuid NOT NULL,
	"task_material_id" uuid,
	"price_item_id" uuid,
	"description" text NOT NULL,
	"quantity_hundredths" integer NOT NULL,
	"unit" "unit" NOT NULL,
	"unit_price_cents" integer,
	"price_source" "price_source" NOT NULL,
	"article_code" text,
	"line_amount_cents" bigint,
	"is_removed" boolean DEFAULT false NOT NULL,
	CONSTRAINT "invoice_lines_version_position_unique" UNIQUE("version_id","position"),
	CONSTRAINT "invoice_lines_position_range" CHECK ("invoice_lines"."position" between 1 and 100),
	CONSTRAINT "invoice_lines_description_length" CHECK (char_length("invoice_lines"."description") between 1 and 200),
	CONSTRAINT "invoice_lines_quantity_range" CHECK ("invoice_lines"."quantity_hundredths" between 1 and 99999),
	CONSTRAINT "invoice_lines_unit_price_range" CHECK ("invoice_lines"."unit_price_cents" is null or "invoice_lines"."unit_price_cents" between 0 and 1000000),
	CONSTRAINT "invoice_lines_article_code_length" CHECK ("invoice_lines"."article_code" is null or char_length("invoice_lines"."article_code") <= 50)
);
--> statement-breakpoint
ALTER TABLE "invoice_lines" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoice_proposal_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"proposal_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"action" "proposal_event" NOT NULL,
	"actor_id" uuid,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reason" text,
	"export_number" integer,
	"invoice_number" text,
	CONSTRAINT "invoice_proposal_events_reason_length" CHECK ("invoice_proposal_events"."reason" is null or char_length("invoice_proposal_events"."reason") <= 500),
	CONSTRAINT "invoice_proposal_events_invoice_number_length" CHECK ("invoice_proposal_events"."invoice_number" is null or char_length("invoice_proposal_events"."invoice_number") <= 50)
);
--> statement-breakpoint
ALTER TABLE "invoice_proposal_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoice_proposal_tasks" (
	"proposal_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"counts" boolean NOT NULL,
	CONSTRAINT "invoice_proposal_tasks_proposal_id_task_id_pk" PRIMARY KEY("proposal_id","task_id")
);
--> statement-breakpoint
ALTER TABLE "invoice_proposal_tasks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoice_proposal_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"proposal_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"subtotal_cents" bigint,
	"vat_cents" bigint,
	"total_cents" bigint,
	"vat_rate_basis_points" integer NOT NULL,
	"approved_at" timestamp with time zone,
	"approved_by" uuid,
	"billing_name" text,
	"billing_kind" "customer_kind",
	"billing_enterprise_number" text,
	"billing_street" text,
	"billing_postal_code" text,
	"billing_city" text,
	"billing_package_customer_number" text,
	CONSTRAINT "invoice_proposal_versions_proposal_version_unique" UNIQUE("proposal_id","version"),
	CONSTRAINT "invoice_proposal_versions_version_positive" CHECK ("invoice_proposal_versions"."version" >= 1),
	CONSTRAINT "invoice_proposal_versions_totals_complete" CHECK (num_nonnulls("invoice_proposal_versions"."subtotal_cents", "invoice_proposal_versions"."vat_cents", "invoice_proposal_versions"."total_cents") in (0, 3))
);
--> statement-breakpoint
ALTER TABLE "invoice_proposal_versions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoice_proposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer GENERATED ALWAYS AS IDENTITY (sequence name "invoice_proposals_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1001 CACHE 1),
	"customer_id" uuid NOT NULL,
	"status" "proposal_status" NOT NULL,
	"current_version" integer DEFAULT 1 NOT NULL,
	"invoice_number" text,
	"credit_note_number" text,
	"closing_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	CONSTRAINT "invoice_proposals_number_unique" UNIQUE("number"),
	CONSTRAINT "invoice_proposals_current_version_positive" CHECK ("invoice_proposals"."current_version" >= 1),
	CONSTRAINT "invoice_proposals_invoice_number_length" CHECK ("invoice_proposals"."invoice_number" is null or char_length("invoice_proposals"."invoice_number") <= 50),
	CONSTRAINT "invoice_proposals_credit_note_number_length" CHECK ("invoice_proposals"."credit_note_number" is null or char_length("invoice_proposals"."credit_note_number") <= 50),
	CONSTRAINT "invoice_proposals_closing_reason_length" CHECK ("invoice_proposals"."closing_reason" is null or char_length("invoice_proposals"."closing_reason") <= 500)
);
--> statement-breakpoint
ALTER TABLE "invoice_proposals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoice_export_items" (
	"export_id" uuid NOT NULL,
	"version_id" uuid NOT NULL,
	CONSTRAINT "invoice_export_items_export_id_version_id_pk" PRIMARY KEY("export_id","version_id"),
	CONSTRAINT "invoice_export_items_version_unique" UNIQUE("version_id")
);
--> statement-breakpoint
ALTER TABLE "invoice_export_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoice_exports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" integer GENERATED ALWAYS AS IDENTITY (sequence name "invoice_exports_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid NOT NULL,
	CONSTRAINT "invoice_exports_number_unique" UNIQUE("number")
);
--> statement-breakpoint
ALTER TABLE "invoice_exports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoicing_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trigger" "run_trigger" NOT NULL,
	"started_by" uuid,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"outcome" "run_outcome" NOT NULL,
	"proposals_created" integer DEFAULT 0 NOT NULL,
	"start_date" date NOT NULL,
	"error_kind" text
);
--> statement-breakpoint
ALTER TABLE "invoicing_runs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "invoice_lines" ADD CONSTRAINT "invoice_lines_version_id_invoice_proposal_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."invoice_proposal_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_lines" ADD CONSTRAINT "invoice_lines_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_lines" ADD CONSTRAINT "invoice_lines_task_material_id_task_materials_id_fk" FOREIGN KEY ("task_material_id") REFERENCES "public"."task_materials"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_lines" ADD CONSTRAINT "invoice_lines_price_item_id_price_items_id_fk" FOREIGN KEY ("price_item_id") REFERENCES "public"."price_items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_proposal_events" ADD CONSTRAINT "invoice_proposal_events_proposal_id_invoice_proposals_id_fk" FOREIGN KEY ("proposal_id") REFERENCES "public"."invoice_proposals"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_proposal_events" ADD CONSTRAINT "invoice_proposal_events_actor_id_profiles_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_proposal_tasks" ADD CONSTRAINT "invoice_proposal_tasks_proposal_id_invoice_proposals_id_fk" FOREIGN KEY ("proposal_id") REFERENCES "public"."invoice_proposals"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_proposal_tasks" ADD CONSTRAINT "invoice_proposal_tasks_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_proposal_versions" ADD CONSTRAINT "invoice_proposal_versions_proposal_id_invoice_proposals_id_fk" FOREIGN KEY ("proposal_id") REFERENCES "public"."invoice_proposals"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_proposal_versions" ADD CONSTRAINT "invoice_proposal_versions_approved_by_profiles_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_proposals" ADD CONSTRAINT "invoice_proposals_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_proposals" ADD CONSTRAINT "invoice_proposals_updated_by_profiles_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_export_items" ADD CONSTRAINT "invoice_export_items_export_id_invoice_exports_id_fk" FOREIGN KEY ("export_id") REFERENCES "public"."invoice_exports"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_export_items" ADD CONSTRAINT "invoice_export_items_version_id_invoice_proposal_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."invoice_proposal_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_exports" ADD CONSTRAINT "invoice_exports_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoicing_runs" ADD CONSTRAINT "invoicing_runs_started_by_profiles_id_fk" FOREIGN KEY ("started_by") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "invoice_proposal_events_proposal_occurred_idx" ON "invoice_proposal_events" USING btree ("proposal_id","occurred_at");--> statement-breakpoint
CREATE INDEX "invoice_proposal_tasks_task_idx" ON "invoice_proposal_tasks" USING btree ("task_id");--> statement-breakpoint
CREATE UNIQUE INDEX "invoice_proposal_tasks_counting_task_idx" ON "invoice_proposal_tasks" USING btree ("task_id") WHERE "invoice_proposal_tasks"."counts";--> statement-breakpoint
CREATE INDEX "invoice_proposals_status_created_idx" ON "invoice_proposals" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "invoice_proposals_customer_idx" ON "invoice_proposals" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "invoicing_runs_started_idx" ON "invoicing_runs" USING btree ("started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "invoicing_runs_one_running_idx" ON "invoicing_runs" USING btree ("outcome") WHERE "invoicing_runs"."outcome" = 'running';
--> statement-breakpoint
-- The rest of this migration is written by hand: drizzle-kit generates no functions or triggers.
-- It only adds (BT-F06): nothing is removed or renamed. Like the guards of 0009 and 0014 these
-- protect against mistakes in the code, not against somebody with access to the database.
-- ADR-0003: `invoice_proposals.updated_at` is the version of a proposal.
CREATE FUNCTION "public"."invoice_proposals_set_updated_at"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
	NEW.updated_at := greatest(clock_timestamp(), OLD.updated_at + interval '1 microsecond');
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "invoice_proposals_set_updated_at"
BEFORE UPDATE ON "public"."invoice_proposals"
FOR EACH ROW EXECUTE FUNCTION "public"."invoice_proposals_set_updated_at"();
--> statement-breakpoint
-- `counts` always follows the status of the proposal, whatever the application writes. The lock on
-- the proposal makes a change of status wait for this row, and the other way around.
CREATE FUNCTION "public"."invoice_proposal_tasks_set_counts"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
	SELECT status::text IN ('concept', 'approved', 'delivered', 'invoiced', 'not_invoiced')
	INTO NEW.counts
	FROM public.invoice_proposals
	WHERE id = NEW.proposal_id
	FOR SHARE;
	-- No proposal: leave the refusal to the foreign key.
	NEW.counts := coalesce(NEW.counts, false);
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "invoice_proposal_tasks_set_counts"
BEFORE INSERT OR UPDATE ON "public"."invoice_proposal_tasks"
FOR EACH ROW EXECUTE FUNCTION "public"."invoice_proposal_tasks_set_counts"();
--> statement-breakpoint
CREATE FUNCTION "public"."invoice_proposals_sync_counts"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
	-- The update fires `invoice_proposal_tasks_set_counts`, which reads the new status.
	UPDATE public.invoice_proposal_tasks SET counts = counts WHERE proposal_id = NEW.id;
	RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "invoice_proposals_sync_counts"
AFTER UPDATE ON "public"."invoice_proposals"
FOR EACH ROW WHEN (NEW.status IS DISTINCT FROM OLD.status)
EXECUTE FUNCTION "public"."invoice_proposals_sync_counts"();
--> statement-breakpoint
-- An approved version is fixed (A80). The only change left is "terug naar concept": clear the
-- approval (and the copy of the billing data) of a version that is in no export file.
CREATE FUNCTION "public"."invoice_proposal_versions_guard"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
DECLARE
	revertible constant text[] := ARRAY['approved_at', 'approved_by', 'billing_name', 'billing_kind',
		'billing_enterprise_number', 'billing_street', 'billing_postal_code', 'billing_city',
		'billing_package_customer_number'];
BEGIN
	IF OLD.approved_at IS NULL THEN
		IF TG_OP = 'DELETE' THEN
			RETURN OLD;
		END IF;
		RETURN NEW;
	END IF;
	IF TG_OP = 'UPDATE' THEN
		IF NEW.approved_at IS NULL
			AND NEW.approved_by IS NULL
			AND to_jsonb(NEW) - revertible = to_jsonb(OLD) - revertible
			-- Every value that is left is the old one: cleared or unchanged.
			AND to_jsonb(OLD) @> jsonb_strip_nulls(to_jsonb(NEW))
			AND NOT EXISTS (SELECT 1 FROM public.invoice_export_items WHERE version_id = OLD.id)
		THEN
			RETURN NEW;
		END IF;
	END IF;
	RAISE EXCEPTION 'an approved proposal version cannot change: % is not allowed', TG_OP
		USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "invoice_proposal_versions_guard_row"
BEFORE UPDATE OR DELETE ON "public"."invoice_proposal_versions"
FOR EACH ROW EXECUTE FUNCTION "public"."invoice_proposal_versions_guard"();
--> statement-breakpoint
CREATE FUNCTION "public"."invoice_lines_guard"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
DECLARE
	touched uuid[];
	version record;
BEGIN
	IF TG_OP = 'INSERT' THEN
		touched := ARRAY[NEW.version_id];
	ELSIF TG_OP = 'DELETE' THEN
		touched := ARRAY[OLD.version_id];
	ELSE
		touched := ARRAY[OLD.version_id, NEW.version_id];
	END IF;
	-- Lock first and look afterwards: an approval that is not committed yet is waited for.
	FOR version IN
		SELECT approved_at FROM public.invoice_proposal_versions WHERE id = ANY (touched) FOR SHARE
	LOOP
		IF version.approved_at IS NOT NULL THEN
			RAISE EXCEPTION 'the lines of an approved proposal version cannot change: % is not allowed', TG_OP
				USING ERRCODE = 'restrict_violation';
		END IF;
	END LOOP;
	IF TG_OP = 'DELETE' THEN
		RETURN OLD;
	END IF;
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "invoice_lines_guard_row"
BEFORE INSERT OR UPDATE OR DELETE ON "public"."invoice_lines"
FOR EACH ROW EXECUTE FUNCTION "public"."invoice_lines_guard"();
--> statement-breakpoint
-- The history is append-only (US-74 AC-1, A86); versions and lines cannot be emptied either.
CREATE FUNCTION "public"."invoicing_history_guard"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
	RAISE EXCEPTION '% keeps its history: % is not allowed', TG_TABLE_NAME, TG_OP
		USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "invoice_proposal_events_guard_row"
BEFORE UPDATE OR DELETE ON "public"."invoice_proposal_events"
FOR EACH ROW EXECUTE FUNCTION "public"."invoicing_history_guard"();
--> statement-breakpoint
CREATE TRIGGER "invoice_proposal_events_guard_truncate"
BEFORE TRUNCATE ON "public"."invoice_proposal_events"
FOR EACH STATEMENT EXECUTE FUNCTION "public"."invoicing_history_guard"();
--> statement-breakpoint
CREATE TRIGGER "invoice_proposal_versions_guard_truncate"
BEFORE TRUNCATE ON "public"."invoice_proposal_versions"
FOR EACH STATEMENT EXECUTE FUNCTION "public"."invoicing_history_guard"();
--> statement-breakpoint
CREATE TRIGGER "invoice_lines_guard_truncate"
BEFORE TRUNCATE ON "public"."invoice_lines"
FOR EACH STATEMENT EXECUTE FUNCTION "public"."invoicing_history_guard"();
