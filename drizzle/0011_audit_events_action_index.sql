-- Volume test (docs/quality/performance-2026-12.md): the audit queries of the README that filter on `action` without a time
-- limit (auth_ban_repaired, session_expired) read the whole log. This index serves them and the queries on one kind of event.
-- Adds one index; removes, renames and changes nothing, and leaves Row Level Security and the append-only triggers alone.
CREATE INDEX "audit_events_action_occurred_at_idx" ON "audit_events" USING btree ("action","occurred_at");
