ALTER TABLE "event_poll_options" DROP CONSTRAINT "poll_options_ends_after_start";--> statement-breakpoint
ALTER TABLE "event_poll_options" ALTER COLUMN "starts_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "event_poll_options" ALTER COLUMN "ends_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "event_poll_options" ALTER COLUMN "tz" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "event_poll_options" ADD COLUMN "all_day" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "event_poll_options" ADD COLUMN "start_date" date;--> statement-breakpoint
ALTER TABLE "event_poll_options" ADD COLUMN "end_date" date;--> statement-breakpoint
ALTER TABLE "event_poll_options" ADD CONSTRAINT "poll_options_time_shape" CHECK (case
        when "event_poll_options"."all_day" then num_nonnulls("event_poll_options"."start_date", "event_poll_options"."end_date") = 2 and num_nonnulls("event_poll_options"."starts_at", "event_poll_options"."ends_at", "event_poll_options"."tz") = 0
        else num_nonnulls("event_poll_options"."starts_at", "event_poll_options"."ends_at", "event_poll_options"."tz") = 3 and num_nonnulls("event_poll_options"."start_date", "event_poll_options"."end_date") = 0
      end);--> statement-breakpoint
ALTER TABLE "event_poll_options" ADD CONSTRAINT "poll_options_ends_after_start" CHECK (("event_poll_options"."end_date" is null or "event_poll_options"."end_date" >= "event_poll_options"."start_date") and ("event_poll_options"."ends_at" is null or "event_poll_options"."ends_at" >= "event_poll_options"."starts_at"));--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_poll_shape" CHECK ("events"."status" <> 'polling' or ("events"."group_id" is not null and not "events"."hidden" and "events"."rrule" is null));