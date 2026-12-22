CREATE TYPE "public"."plan_mode" AS ENUM('same', 'day_by_day');--> statement-breakpoint
CREATE TYPE "public"."plan_source" AS ENUM('task', 'day');--> statement-breakpoint
CREATE TABLE "plan_skips" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"plan_id" uuid NOT NULL,
	"source" "plan_source" NOT NULL,
	"plan_task_id" uuid,
	"date" date NOT NULL,
	CONSTRAINT "plan_skips_slot" UNIQUE NULLS NOT DISTINCT("plan_id","source","plan_task_id","date")
);
--> statement-breakpoint
ALTER TABLE "plan_tasks" ADD COLUMN "detail" text;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "mode" "plan_mode" DEFAULT 'same' NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "day_weekdays" smallint[] DEFAULT '{1,2,3,4,5,6,7}' NOT NULL;--> statement-breakpoint
ALTER TABLE "todos" ADD COLUMN "detail" text;--> statement-breakpoint
ALTER TABLE "todos" ADD COLUMN "plan_date" date;--> statement-breakpoint
ALTER TABLE "todos" ADD COLUMN "plan_source" "plan_source";--> statement-breakpoint
ALTER TABLE "plan_skips" ADD CONSTRAINT "plan_skips_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_skips" ADD CONSTRAINT "plan_skips_plan_task_id_plan_tasks_id_fk" FOREIGN KEY ("plan_task_id") REFERENCES "public"."plan_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "plan_skips_task_idx" ON "plan_skips" USING btree ("plan_task_id");