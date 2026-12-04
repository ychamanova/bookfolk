CREATE TABLE "poll_options" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"poll_id" uuid NOT NULL,
	"title" text NOT NULL,
	"author" text,
	"open_library_key" text,
	"cover_id" integer,
	"position" smallint NOT NULL,
	CONSTRAINT "poll_options_title_check" CHECK (char_length("poll_options"."title") BETWEEN 1 AND 200)
);
--> statement-breakpoint
CREATE TABLE "poll_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"poll_id" uuid NOT NULL,
	"display_name" text NOT NULL,
	"role" text NOT NULL,
	"token_hash" text NOT NULL,
	"user_id" uuid,
	"voted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "poll_participants_role_check" CHECK ("poll_participants"."role" IN ('organizer', 'voter')),
	CONSTRAINT "poll_participants_name_check" CHECK (char_length("poll_participants"."display_name") BETWEEN 1 AND 40)
);
--> statement-breakpoint
CREATE TABLE "poll_scores" (
	"participant_id" uuid NOT NULL,
	"option_id" uuid NOT NULL,
	"score" smallint NOT NULL,
	CONSTRAINT "poll_scores_pkey" PRIMARY KEY("participant_id","option_id"),
	CONSTRAINT "poll_scores_score_check" CHECK ("poll_scores"."score" BETWEEN 0 AND 5)
);
--> statement-breakpoint
CREATE TABLE "polls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"winner_option_id" uuid,
	"club_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	CONSTRAINT "polls_status_check" CHECK ("polls"."status" IN ('open', 'closed')),
	CONSTRAINT "polls_closed_check" CHECK (("polls"."status" = 'closed') = ("polls"."closed_at" IS NOT NULL)),
	CONSTRAINT "polls_title_check" CHECK (char_length("polls"."title") BETWEEN 1 AND 80)
);
--> statement-breakpoint
ALTER TABLE "poll_options" ADD CONSTRAINT "poll_options_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "public"."polls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poll_participants" ADD CONSTRAINT "poll_participants_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "public"."polls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poll_participants" ADD CONSTRAINT "poll_participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "neon_auth"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poll_scores" ADD CONSTRAINT "poll_scores_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "public"."poll_participants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poll_scores" ADD CONSTRAINT "poll_scores_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "public"."poll_options"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "polls" ADD CONSTRAINT "polls_club_id_fkey" FOREIGN KEY ("club_id") REFERENCES "public"."book_clubs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "poll_options_title_unique" ON "poll_options" USING btree ("poll_id",lower("title"));--> statement-breakpoint
CREATE UNIQUE INDEX "poll_participants_token_unique" ON "poll_participants" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "poll_participants_user_unique" ON "poll_participants" USING btree ("poll_id","user_id") WHERE "poll_participants"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "poll_participants_organizer_unique" ON "poll_participants" USING btree ("poll_id") WHERE "poll_participants"."role" = 'organizer';--> statement-breakpoint
CREATE INDEX "poll_participants_poll_idx" ON "poll_participants" USING btree ("poll_id");--> statement-breakpoint
CREATE INDEX "poll_scores_option_idx" ON "poll_scores" USING btree ("option_id");--> statement-breakpoint
CREATE INDEX "polls_club_idx" ON "polls" USING btree ("club_id");