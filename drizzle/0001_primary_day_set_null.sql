ALTER TABLE "groups" DROP CONSTRAINT "groups_primary_special_day_id_special_days_id_fk";
--> statement-breakpoint
ALTER TABLE "groups" ADD CONSTRAINT "groups_primary_special_day_id_special_days_id_fk" FOREIGN KEY ("primary_special_day_id") REFERENCES "public"."special_days"("id") ON DELETE set null ON UPDATE no action;