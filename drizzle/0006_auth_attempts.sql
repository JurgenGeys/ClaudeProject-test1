CREATE TYPE "public"."auth_attempt_kind" AS ENUM('login', 'password_reset');--> statement-breakpoint
CREATE TABLE "auth_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "auth_attempt_kind" NOT NULL,
	"email" text NOT NULL,
	"ip" text NOT NULL,
	"attempted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auth_attempts_email_length" CHECK (char_length("auth_attempts"."email") between 1 and 320),
	CONSTRAINT "auth_attempts_ip_length" CHECK (char_length("auth_attempts"."ip") between 1 and 64)
);
--> statement-breakpoint
ALTER TABLE "auth_attempts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "auth_attempts_email_attempted_at_idx" ON "auth_attempts" USING btree ("email","attempted_at");--> statement-breakpoint
CREATE INDEX "auth_attempts_ip_attempted_at_idx" ON "auth_attempts" USING btree ("ip","attempted_at");--> statement-breakpoint
CREATE INDEX "auth_attempts_attempted_at_idx" ON "auth_attempts" USING btree ("attempted_at");