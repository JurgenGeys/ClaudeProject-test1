-- BT-K01 (US-01 AC-6, decision K-K6 of Jurgen, 22/12/2026): every task has an estimated duration.
-- Existing tasks without one get 45 minutes; the column then gets that default and becomes required.
-- Changes only empty values; removes and renames nothing, and leaves Row Level Security and the
-- check constraint `tasks_estimated_minutes_valid` as they are. The trigger of ADR-0003 gives the
-- filled tasks a new `updated_at`, so a form that was opened before is refused as changed.
UPDATE "tasks" SET "estimated_minutes" = 45 WHERE "estimated_minutes" IS NULL;--> statement-breakpoint
ALTER TABLE "tasks" ALTER COLUMN "estimated_minutes" SET DEFAULT 45;--> statement-breakpoint
ALTER TABLE "tasks" ALTER COLUMN "estimated_minutes" SET NOT NULL;
