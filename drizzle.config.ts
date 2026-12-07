import { createRequire } from "node:module";
import { defineConfig } from "drizzle-kit";
import { directDatabaseUrl } from "./src/lib/db/connection";

const require = createRequire(import.meta.url);
require("@next/env").loadEnvConfig(process.cwd());

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  schemaFilter: ["public"],
  tablesFilter: [
    "book_clubs",
    "book_club_members",
    "book_club_invitations",
    "polls",
    "poll_options",
    "poll_participants",
    "poll_scores",
    "shelf_books",
    "shelf_notes",
    "club_meetings",
    "meeting_rsvps",
    "meeting_entries",
    "meeting_time_options",
    "meeting_time_votes",
    "poll_time_options",
    "poll_time_votes",
  ],
  dbCredentials: { url: directDatabaseUrl() },
});
