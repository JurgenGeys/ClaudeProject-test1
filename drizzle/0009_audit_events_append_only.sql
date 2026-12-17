-- ADR-0007: `audit_events` is append-only. A trigger refuses every UPDATE, every TRUNCATE and every DELETE
-- of a row younger than 90 days, also for the owner of the table (which bypasses Row Level Security and
-- the revoke). Only rows older than the floor can be deleted: that is the clean-up after the retention
-- period of 12 months (`src/lib/audit/retention.ts`), and the floor means that a bug in the application
-- cannot wipe the recent log. It protects against the ordinary update and delete paths in the code
-- (mistakes), not against intent: the application connects as the owner of the table, so arbitrary SQL
-- (through an SQL injection bug, or somebody with the database password) can drop the trigger
-- (ADR-0007, "Beperking").
-- Adds two functions and two triggers; removes and renames nothing. Like 0005 it is written by hand:
-- drizzle-kit generates no triggers.
CREATE FUNCTION "public"."audit_events_guard_row"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
	IF TG_OP = 'DELETE' AND OLD.occurred_at < now() - interval '90 days' THEN
		RETURN OLD;
	END IF;
	RAISE EXCEPTION 'audit_events is append-only: % is not allowed', TG_OP
		USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE FUNCTION "public"."audit_events_guard_truncate"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
	RAISE EXCEPTION 'audit_events is append-only: TRUNCATE is not allowed'
		USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "audit_events_guard_row"
BEFORE UPDATE OR DELETE ON "public"."audit_events"
FOR EACH ROW EXECUTE FUNCTION "public"."audit_events_guard_row"();
--> statement-breakpoint
CREATE TRIGGER "audit_events_guard_truncate"
BEFORE TRUNCATE ON "public"."audit_events"
FOR EACH STATEMENT EXECUTE FUNCTION "public"."audit_events_guard_truncate"();
