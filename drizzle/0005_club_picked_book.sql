ALTER TABLE "book_clubs" ADD COLUMN "picked_title" text;--> statement-breakpoint
ALTER TABLE "book_clubs" ADD COLUMN "picked_author" text;--> statement-breakpoint
ALTER TABLE "book_clubs" ADD COLUMN "picked_open_library_key" text;--> statement-breakpoint
ALTER TABLE "book_clubs" ADD COLUMN "picked_cover_id" integer;--> statement-breakpoint
ALTER TABLE "book_clubs" ADD COLUMN "picked_at" timestamp with time zone;