CREATE TABLE "audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_id" uuid,
	"action" text NOT NULL,
	"outcome" text NOT NULL,
	"object_type" text,
	"object_id" uuid,
	"details" jsonb,
	CONSTRAINT "audit_events_action_length" CHECK (char_length("audit_events"."action") between 1 and 64),
	CONSTRAINT "audit_events_outcome_valid" CHECK ("audit_events"."outcome" in ('success', 'refused', 'failed')),
	CONSTRAINT "audit_events_object_type_length" CHECK ("audit_events"."object_type" is null or char_length("audit_events"."object_type") between 1 and 32),
	CONSTRAINT "audit_events_details_size" CHECK ("audit_events"."details" is null or pg_column_size("audit_events"."details") <= 2000)
);
--> statement-breakpoint
ALTER TABLE "audit_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "audit_events_occurred_at_idx" ON "audit_events" USING btree ("occurred_at");--> statement-breakpoint
CREATE INDEX "audit_events_actor_occurred_at_idx" ON "audit_events" USING btree ("actor_id","occurred_at");--> statement-breakpoint
CREATE INDEX "audit_events_object_occurred_at_idx" ON "audit_events" USING btree ("object_type","object_id","occurred_at");--> statement-breakpoint
-- ADR-0007: only the server (Drizzle, as the owner) touches this table. RLS is on without policies; on top of
-- that the Supabase API roles lose every privilege, so they get a refusal instead of an empty answer. This
-- includes `service_role`: the application never uses it for this table (Drizzle connects as the owner).
REVOKE ALL ON TABLE "audit_events" FROM "anon", "authenticated", "service_role";
