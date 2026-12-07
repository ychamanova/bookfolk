CREATE TABLE "poll_time_options" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"poll_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "poll_time_votes" (
	"participant_id" uuid NOT NULL,
	"time_option_id" uuid NOT NULL,
	CONSTRAINT "poll_time_votes_pkey" PRIMARY KEY("participant_id","time_option_id")
);
--> statement-breakpoint
ALTER TABLE "poll_time_options" ADD CONSTRAINT "poll_time_options_poll_id_fkey" FOREIGN KEY ("poll_id") REFERENCES "public"."polls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poll_time_votes" ADD CONSTRAINT "poll_time_votes_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "public"."poll_participants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "poll_time_votes" ADD CONSTRAINT "poll_time_votes_time_option_id_fkey" FOREIGN KEY ("time_option_id") REFERENCES "public"."poll_time_options"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "poll_time_options_poll_time_unique" ON "poll_time_options" USING btree ("poll_id","starts_at");