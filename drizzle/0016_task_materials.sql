CREATE TYPE "public"."material_source" AS ENUM('technician', 'backoffice');--> statement-breakpoint
CREATE TABLE "task_materials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL,
	"source" "material_source" NOT NULL,
	"price_item_id" uuid,
	"free_description" text,
	"unit" "unit" NOT NULL,
	"quantity_hundredths" integer NOT NULL,
	"free_unit_price_cents" integer,
	"entered_by" uuid NOT NULL,
	"entered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"corrected_quantity_hundredths" integer,
	"removed_at" timestamp with time zone,
	"correction_reason" text,
	"corrected_by" uuid,
	"corrected_at" timestamp with time zone,
	CONSTRAINT "task_materials_item_or_description" CHECK (num_nonnulls("task_materials"."price_item_id", "task_materials"."free_description") = 1),
	CONSTRAINT "task_materials_description_length" CHECK ("task_materials"."free_description" is null or char_length("task_materials"."free_description") between 1 and 200),
	CONSTRAINT "task_materials_unit_not_hour" CHECK ("task_materials"."unit" <> 'hour'),
	CONSTRAINT "task_materials_quantity_range" CHECK ("task_materials"."quantity_hundredths" between 1 and 99999),
	CONSTRAINT "task_materials_corrected_quantity_range" CHECK ("task_materials"."corrected_quantity_hundredths" is null or "task_materials"."corrected_quantity_hundredths" between 1 and 99999),
	CONSTRAINT "task_materials_free_price" CHECK ("task_materials"."free_unit_price_cents" is null or ("task_materials"."free_description" is not null and "task_materials"."free_unit_price_cents" between 0 and 1000000)),
	CONSTRAINT "task_materials_correction_complete" CHECK (num_nonnulls("task_materials"."correction_reason", "task_materials"."corrected_by", "task_materials"."corrected_at")
        = case when num_nonnulls("task_materials"."corrected_quantity_hundredths", "task_materials"."removed_at") > 0 then 3 else 0 end),
	CONSTRAINT "task_materials_correction_reason_valid" CHECK ("task_materials"."correction_reason" is null or (char_length(btrim("task_materials"."correction_reason")) > 0 and char_length("task_materials"."correction_reason") <= 500))
);
--> statement-breakpoint
ALTER TABLE "task_materials" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "task_materials" ADD CONSTRAINT "task_materials_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_materials" ADD CONSTRAINT "task_materials_price_item_id_price_items_id_fk" FOREIGN KEY ("price_item_id") REFERENCES "public"."price_items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_materials" ADD CONSTRAINT "task_materials_entered_by_profiles_id_fk" FOREIGN KEY ("entered_by") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_materials" ADD CONSTRAINT "task_materials_corrected_by_profiles_id_fk" FOREIGN KEY ("corrected_by") REFERENCES "public"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_materials_task_idx" ON "task_materials" USING btree ("task_id");