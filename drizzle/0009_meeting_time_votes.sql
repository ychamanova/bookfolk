CREATE TABLE "meeting_time_options" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"meeting_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"proposed_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "meeting_time_votes" (
	"option_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "meeting_time_votes_pkey" PRIMARY KEY("option_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "club_meetings" ADD COLUMN "time_locked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "meeting_time_options" ADD CONSTRAINT "meeting_time_options_meeting_id_fkey" FOREIGN KEY ("meeting_id") REFERENCES "public"."club_meetings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meeting_time_options" ADD CONSTRAINT "meeting_time_options_proposed_by_fkey" FOREIGN KEY ("proposed_by") REFERENCES "neon_auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meeting_time_votes" ADD CONSTRAINT "meeting_time_votes_option_id_fkey" FOREIGN KEY ("option_id") REFERENCES "public"."meeting_time_options"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meeting_time_votes" ADD CONSTRAINT "meeting_time_votes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "neon_auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "meeting_time_options_meeting_time_unique" ON "meeting_time_options" USING btree ("meeting_id","starts_at");--> statement-breakpoint
-- Times already set were chosen by the owner, so keep them.
UPDATE "club_meetings" SET "time_locked" = true WHERE "starts_at" IS NOT NULL;
