ALTER TABLE "poll_participants" ADD COLUMN "resume_key_hash" text;--> statement-breakpoint
ALTER TABLE "poll_participants" ADD COLUMN "club_joined_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "polls" ADD COLUMN "club_started_at" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "poll_participants_resume_key_unique" ON "poll_participants" USING btree ("resume_key_hash") WHERE "poll_participants"."resume_key_hash" IS NOT NULL;