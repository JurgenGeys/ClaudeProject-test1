-- ADR-0003 (addition of 17/12/2026): `customers.updated_at` is the version of a customer (the edit
-- form of B6 compares it, like the task form compares `tasks.updated_at`). The database sets it on
-- every update, whoever writes (Drizzle, raw SQL, a later migration), so a writer cannot forget it.
-- Strictly increasing per row, even if the clock goes back. Adds a function and a trigger; the
-- column already exists, and nothing is removed or renamed. Row Level Security stays on (0001).
-- Like 0005 it is written by hand: drizzle-kit generates no triggers.
CREATE FUNCTION "public"."customers_set_updated_at"() RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
	NEW.updated_at := greatest(clock_timestamp(), OLD.updated_at + interval '1 microsecond');
	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "customers_set_updated_at"
BEFORE UPDATE ON "public"."customers"
FOR EACH ROW EXECUTE FUNCTION "public"."customers_set_updated_at"();
