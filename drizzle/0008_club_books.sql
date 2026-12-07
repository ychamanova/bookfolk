ALTER TABLE "club_meetings" ADD COLUMN "title" text;--> statement-breakpoint
ALTER TABLE "club_meetings" ADD COLUMN "author" text;--> statement-breakpoint
ALTER TABLE "club_meetings" ADD COLUMN "open_library_key" text;--> statement-breakpoint
ALTER TABLE "club_meetings" ADD COLUMN "cover_id" integer;--> statement-breakpoint
-- Every club's directly picked book becomes a club book (creating its meeting
-- if nobody had planned anything yet), carrying the book details over.
INSERT INTO "club_meetings" ("club_id", "book_key")
SELECT "id", coalesce("picked_open_library_key", 'title:' || lower("picked_title"))
FROM "book_clubs"
WHERE "picked_title" IS NOT NULL
ON CONFLICT ("club_id", "book_key") DO NOTHING;--> statement-breakpoint
UPDATE "club_meetings" AS m
SET "title" = c."picked_title",
    "author" = c."picked_author",
    "open_library_key" = c."picked_open_library_key",
    "cover_id" = c."picked_cover_id"
FROM "book_clubs" AS c
WHERE c."id" = m."club_id"
  AND c."picked_title" IS NOT NULL
  AND m."book_key" = coalesce(c."picked_open_library_key", 'title:' || lower(c."picked_title"));--> statement-breakpoint
-- Meetings already planned around a poll winner get that book's details.
UPDATE "club_meetings" AS m
SET "title" = o."title",
    "author" = o."author",
    "open_library_key" = o."open_library_key",
    "cover_id" = o."cover_id"
FROM "polls" AS p
JOIN "poll_options" AS o ON o."id" = p."winner_option_id"
WHERE p."club_id" = m."club_id"
  AND m."title" IS NULL
  AND m."book_key" = coalesce(o."open_library_key", 'title:' || lower(o."title"));--> statement-breakpoint
DELETE FROM "club_meetings" WHERE "title" IS NULL;--> statement-breakpoint
ALTER TABLE "club_meetings" ALTER COLUMN "title" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "book_clubs" DROP COLUMN "picked_title";--> statement-breakpoint
ALTER TABLE "book_clubs" DROP COLUMN "picked_author";--> statement-breakpoint
ALTER TABLE "book_clubs" DROP COLUMN "picked_open_library_key";--> statement-breakpoint
ALTER TABLE "book_clubs" DROP COLUMN "picked_cover_id";--> statement-breakpoint
ALTER TABLE "book_clubs" DROP COLUMN "picked_at";
