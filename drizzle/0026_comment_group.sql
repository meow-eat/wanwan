DROP INDEX "event_comments_event_idx";--> statement-breakpoint
ALTER TABLE "event_comments" ADD COLUMN "group_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "event_comments" ADD CONSTRAINT "event_comments_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_comments_group_idx" ON "event_comments" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "event_comments_event_idx" ON "event_comments" USING btree ("event_id","group_id","id");