CREATE TABLE "shelf_books" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"author" text,
	"open_library_key" text,
	"cover_id" integer,
	"status" text DEFAULT 'want' NOT NULL,
	"current_page" integer,
	"total_pages" integer,
	"rating" smallint,
	"takeaway" text,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shelf_books_status_check" CHECK ("shelf_books"."status" IN ('want', 'reading', 'read')),
	CONSTRAINT "shelf_books_title_check" CHECK (char_length("shelf_books"."title") BETWEEN 1 AND 200),
	CONSTRAINT "shelf_books_rating_check" CHECK ("shelf_books"."rating" IS NULL OR "shelf_books"."rating" BETWEEN 1 AND 5),
	CONSTRAINT "shelf_books_pages_check" CHECK (("shelf_books"."current_page" IS NULL OR "shelf_books"."current_page" >= 0) AND ("shelf_books"."total_pages" IS NULL OR "shelf_books"."total_pages" > 0)),
	CONSTRAINT "shelf_books_takeaway_check" CHECK ("shelf_books"."takeaway" IS NULL OR char_length("shelf_books"."takeaway") <= 5000)
);
--> statement-breakpoint
CREATE TABLE "shelf_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shelf_book_id" uuid NOT NULL,
	"kind" text DEFAULT 'note' NOT NULL,
	"body" text NOT NULL,
	"page" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shelf_notes_kind_check" CHECK ("shelf_notes"."kind" IN ('note', 'quote')),
	CONSTRAINT "shelf_notes_body_check" CHECK (char_length("shelf_notes"."body") BETWEEN 1 AND 5000),
	CONSTRAINT "shelf_notes_page_check" CHECK ("shelf_notes"."page" IS NULL OR "shelf_notes"."page" >= 0)
);
--> statement-breakpoint
ALTER TABLE "shelf_books" ADD CONSTRAINT "shelf_books_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "neon_auth"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shelf_notes" ADD CONSTRAINT "shelf_notes_shelf_book_id_fkey" FOREIGN KEY ("shelf_book_id") REFERENCES "public"."shelf_books"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "shelf_books_user_book_unique" ON "shelf_books" USING btree ("user_id","open_library_key") WHERE "shelf_books"."open_library_key" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "shelf_books_user_idx" ON "shelf_books" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "shelf_notes_book_idx" ON "shelf_notes" USING btree ("shelf_book_id","created_at");