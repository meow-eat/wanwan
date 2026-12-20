CREATE TABLE "category_seeds" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"group_id" uuid,
	"user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "category_seeds_group_unique" UNIQUE("group_id"),
	CONSTRAINT "category_seeds_user_unique" UNIQUE("user_id"),
	CONSTRAINT "category_seeds_one_owner" CHECK (num_nonnulls("category_seeds"."group_id", "category_seeds"."user_id") = 1)
);
--> statement-breakpoint
ALTER TABLE "category_seeds" ADD CONSTRAINT "category_seeds_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category_seeds" ADD CONSTRAINT "category_seeds_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;