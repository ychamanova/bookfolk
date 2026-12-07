import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "./auth-schema";

export const bookClubs = pgTable(
  "book_clubs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    ownerId: uuid("owner_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "book_clubs_owner_id_fkey",
      columns: [table.ownerId],
      foreignColumns: [authUsers.id],
    }).onDelete("cascade"),
    index("book_clubs_owner_idx").on(table.ownerId),
  ],
);

export const bookClubMembers = pgTable(
  "book_club_members",
  {
    clubId: uuid("club_id").notNull(),
    userId: uuid("user_id").notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({
      name: "book_club_members_pkey",
      columns: [table.clubId, table.userId],
    }),
    foreignKey({
      name: "book_club_members_club_id_fkey",
      columns: [table.clubId],
      foreignColumns: [bookClubs.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "book_club_members_user_id_fkey",
      columns: [table.userId],
      foreignColumns: [authUsers.id],
    }).onDelete("cascade"),
    index("book_club_members_user_idx").on(table.userId),
  ],
);

export const bookClubInvitations = pgTable(
  "book_club_invitations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clubId: uuid("club_id").notNull(),
    inviteeEmail: text("invitee_email").notNull(),
    invitedBy: uuid("invited_by").notNull(),
    status: text("status", { enum: ["pending", "accepted"] })
      .default("pending")
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    acceptedAt: timestamp("accepted_at", {
      withTimezone: true,
      mode: "string",
    }),
    acceptedBy: uuid("accepted_by"),
  },
  (table) => [
    foreignKey({
      name: "book_club_invitations_club_id_fkey",
      columns: [table.clubId],
      foreignColumns: [bookClubs.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "book_club_invitations_invited_by_fkey",
      columns: [table.invitedBy],
      foreignColumns: [authUsers.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "book_club_invitations_accepted_by_fkey",
      columns: [table.acceptedBy],
      foreignColumns: [authUsers.id],
    }).onDelete("set null"),
    check(
      "book_club_invitations_invitee_email_check",
      sql`${table.inviteeEmail} = lower(btrim(${table.inviteeEmail})) AND ${table.inviteeEmail} <> ''`,
    ),
    check(
      "book_club_invitations_status_check",
      sql`${table.status} IN ('pending', 'accepted')`,
    ),
    check(
      "book_club_invitations_check",
      sql`(${table.status} = 'accepted') = (${table.acceptedAt} IS NOT NULL)`,
    ),
    uniqueIndex("book_club_invitations_pending_unique")
      .on(table.clubId, table.inviteeEmail)
      .where(sql`${table.status} = 'pending'`),
    index("book_club_invitations_email_idx")
      .on(table.inviteeEmail, table.createdAt.desc().nullsFirst())
      .where(sql`${table.status} = 'pending'`),
  ],
);

// Anonymous book polls. Participants are identified by a hashed cookie token
// until they sign in at the end, when the poll turns into a book club.
export const polls = pgTable(
  "polls",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    status: text("status", { enum: ["open", "closed"] })
      .default("open")
      .notNull(),
    // Not a foreign key, to avoid a polls <-> poll_options cycle. Always set
    // together with status = 'closed' by closePoll.
    winnerOptionId: uuid("winner_option_id"),
    clubId: uuid("club_id"),
    // Set when the organizer's claim creates the club. Stays set if the club
    // is later deleted (club_id becomes null), so the poll isn't reopened.
    clubStartedAt: timestamp("club_started_at", {
      withTimezone: true,
      mode: "string",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    foreignKey({
      name: "polls_club_id_fkey",
      columns: [table.clubId],
      foreignColumns: [bookClubs.id],
    }).onDelete("set null"),
    check("polls_status_check", sql`${table.status} IN ('open', 'closed')`),
    check(
      "polls_closed_check",
      sql`(${table.status} = 'closed') = (${table.closedAt} IS NOT NULL)`,
    ),
    check(
      "polls_title_check",
      sql`char_length(${table.title}) BETWEEN 1 AND 80`,
    ),
    index("polls_club_idx").on(table.clubId),
  ],
);

export const pollOptions = pgTable(
  "poll_options",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pollId: uuid("poll_id").notNull(),
    title: text("title").notNull(),
    author: text("author"),
    openLibraryKey: text("open_library_key"),
    coverId: integer("cover_id"),
    position: smallint("position").notNull(),
  },
  (table) => [
    foreignKey({
      name: "poll_options_poll_id_fkey",
      columns: [table.pollId],
      foreignColumns: [polls.id],
    }).onDelete("cascade"),
    check(
      "poll_options_title_check",
      sql`char_length(${table.title}) BETWEEN 1 AND 200`,
    ),
    uniqueIndex("poll_options_title_unique").on(
      table.pollId,
      sql`lower(${table.title})`,
    ),
  ],
);

export const pollParticipants = pgTable(
  "poll_participants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pollId: uuid("poll_id").notNull(),
    displayName: text("display_name").notNull(),
    role: text("role", { enum: ["organizer", "voter"] }).notNull(),
    tokenHash: text("token_hash").notNull(),
    // Second credential for the organizer's private "resume" link, minted on
    // demand so the cookie token itself is never rendered.
    resumeKeyHash: text("resume_key_hash"),
    userId: uuid("user_id"),
    // Set once this ballot's account has been added to the club, so a member
    // who leaves can't rejoin by claiming the ballot again.
    clubJoinedAt: timestamp("club_joined_at", {
      withTimezone: true,
      mode: "string",
    }),
    votedAt: timestamp("voted_at", { withTimezone: true, mode: "string" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "poll_participants_poll_id_fkey",
      columns: [table.pollId],
      foreignColumns: [polls.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "poll_participants_user_id_fkey",
      columns: [table.userId],
      foreignColumns: [authUsers.id],
    }).onDelete("set null"),
    check(
      "poll_participants_role_check",
      sql`${table.role} IN ('organizer', 'voter')`,
    ),
    check(
      "poll_participants_name_check",
      sql`char_length(${table.displayName}) BETWEEN 1 AND 40`,
    ),
    uniqueIndex("poll_participants_token_unique").on(table.tokenHash),
    uniqueIndex("poll_participants_resume_key_unique")
      .on(table.resumeKeyHash)
      .where(sql`${table.resumeKeyHash} IS NOT NULL`),
    uniqueIndex("poll_participants_user_unique")
      .on(table.pollId, table.userId)
      .where(sql`${table.userId} IS NOT NULL`),
    uniqueIndex("poll_participants_organizer_unique")
      .on(table.pollId)
      .where(sql`${table.role} = 'organizer'`),
    index("poll_participants_poll_idx").on(table.pollId),
  ],
);

export const pollScores = pgTable(
  "poll_scores",
  {
    participantId: uuid("participant_id").notNull(),
    optionId: uuid("option_id").notNull(),
    score: smallint("score").notNull(),
  },
  (table) => [
    primaryKey({
      name: "poll_scores_pkey",
      columns: [table.participantId, table.optionId],
    }),
    foreignKey({
      name: "poll_scores_participant_id_fkey",
      columns: [table.participantId],
      foreignColumns: [pollParticipants.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "poll_scores_option_id_fkey",
      columns: [table.optionId],
      foreignColumns: [pollOptions.id],
    }).onDelete("cascade"),
    check("poll_scores_score_check", sql`${table.score} BETWEEN 0 AND 5`),
    index("poll_scores_option_idx").on(table.optionId),
  ],
);

// A reader's personal shelf. Each row is one book on one user's shelf, with
// their own status, progress, rating and takeaway; notes hang off it.
export const shelfBooks = pgTable(
  "shelf_books",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull(),
    title: text("title").notNull(),
    author: text("author"),
    openLibraryKey: text("open_library_key"),
    coverId: integer("cover_id"),
    status: text("status", { enum: ["want", "reading", "read"] })
      .default("want")
      .notNull(),
    currentPage: integer("current_page"),
    totalPages: integer("total_pages"),
    rating: smallint("rating"),
    takeaway: text("takeaway"),
    // When the takeaway was last saved; shown as a date stamp under it.
    takeawaySavedAt: timestamp("takeaway_saved_at", {
      withTimezone: true,
      mode: "string",
    }),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "string" }),
    finishedAt: timestamp("finished_at", {
      withTimezone: true,
      mode: "string",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "shelf_books_user_id_fkey",
      columns: [table.userId],
      foreignColumns: [authUsers.id],
    }).onDelete("cascade"),
    check(
      "shelf_books_status_check",
      sql`${table.status} IN ('want', 'reading', 'read')`,
    ),
    check(
      "shelf_books_title_check",
      sql`char_length(${table.title}) BETWEEN 1 AND 200`,
    ),
    check(
      "shelf_books_rating_check",
      sql`${table.rating} IS NULL OR ${table.rating} BETWEEN 1 AND 5`,
    ),
    check(
      "shelf_books_pages_check",
      sql`(${table.currentPage} IS NULL OR ${table.currentPage} >= 0) AND (${table.totalPages} IS NULL OR ${table.totalPages} > 0)`,
    ),
    check(
      "shelf_books_takeaway_check",
      sql`${table.takeaway} IS NULL OR char_length(${table.takeaway}) <= 5000`,
    ),
    // The same Open Library book can be on a shelf only once.
    uniqueIndex("shelf_books_user_book_unique")
      .on(table.userId, table.openLibraryKey)
      .where(sql`${table.openLibraryKey} IS NOT NULL`),
    index("shelf_books_user_idx").on(table.userId),
  ],
);

export const shelfNotes = pgTable(
  "shelf_notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    shelfBookId: uuid("shelf_book_id").notNull(),
    kind: text("kind", { enum: ["note", "quote"] })
      .default("note")
      .notNull(),
    body: text("body").notNull(),
    page: integer("page"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "shelf_notes_shelf_book_id_fkey",
      columns: [table.shelfBookId],
      foreignColumns: [shelfBooks.id],
    }).onDelete("cascade"),
    check("shelf_notes_kind_check", sql`${table.kind} IN ('note', 'quote')`),
    check(
      "shelf_notes_body_check",
      sql`char_length(${table.body}) BETWEEN 1 AND 5000`,
    ),
    check(
      "shelf_notes_page_check",
      sql`${table.page} IS NULL OR ${table.page} >= 0`,
    ),
    index("shelf_notes_book_idx").on(table.shelfBookId, table.createdAt),
  ],
);

// A book on a club's list, with the get-together planned around it. A club
// can plan several at once. One per club per book, keyed by a stable book key
// (the Open Library key, or "title:" plus the lowercased title).
export const clubMeetings = pgTable(
  "club_meetings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clubId: uuid("club_id").notNull(),
    bookKey: text("book_key").notNull(),
    title: text("title").notNull(),
    author: text("author"),
    openLibraryKey: text("open_library_key"),
    coverId: integer("cover_id"),
    startsAt: timestamp("starts_at", { withTimezone: true, mode: "string" }),
    // True once the owner sets the time by hand. Until then startsAt follows
    // the most-voted proposed time.
    timeLocked: boolean("time_locked").default(false).notNull(),
    place: text("place"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "club_meetings_club_id_fkey",
      columns: [table.clubId],
      foreignColumns: [bookClubs.id],
    }).onDelete("cascade"),
    uniqueIndex("club_meetings_club_book_unique").on(
      table.clubId,
      table.bookKey,
    ),
    check(
      "club_meetings_place_check",
      sql`${table.place} IS NULL OR char_length(${table.place}) <= 200`,
    ),
  ],
);

export const meetingRsvps = pgTable(
  "meeting_rsvps",
  {
    meetingId: uuid("meeting_id").notNull(),
    userId: uuid("user_id").notNull(),
    status: text("status", { enum: ["going", "not_going"] }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({
      name: "meeting_rsvps_pkey",
      columns: [table.meetingId, table.userId],
    }),
    foreignKey({
      name: "meeting_rsvps_meeting_id_fkey",
      columns: [table.meetingId],
      foreignColumns: [clubMeetings.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "meeting_rsvps_user_id_fkey",
      columns: [table.userId],
      foreignColumns: [authUsers.id],
    }).onDelete("cascade"),
    check(
      "meeting_rsvps_status_check",
      sql`${table.status} IN ('going', 'not_going')`,
    ),
  ],
);

// Discussion questions ("question") and what people are bringing ("item").
export const meetingEntries = pgTable(
  "meeting_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    meetingId: uuid("meeting_id").notNull(),
    userId: uuid("user_id").notNull(),
    kind: text("kind", { enum: ["question", "item"] }).notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "meeting_entries_meeting_id_fkey",
      columns: [table.meetingId],
      foreignColumns: [clubMeetings.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "meeting_entries_user_id_fkey",
      columns: [table.userId],
      foreignColumns: [authUsers.id],
    }).onDelete("cascade"),
    check(
      "meeting_entries_kind_check",
      sql`${table.kind} IN ('question', 'item')`,
    ),
    check(
      "meeting_entries_body_check",
      sql`char_length(${table.body}) BETWEEN 1 AND 500`,
    ),
    index("meeting_entries_meeting_idx").on(table.meetingId),
  ],
);

// Times members propose for a meeting. Everyone votes for each time they can
// make; the most votes (earliest on a tie) becomes the meeting time.
export const meetingTimeOptions = pgTable(
  "meeting_time_options",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    meetingId: uuid("meeting_id").notNull(),
    startsAt: timestamp("starts_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
    proposedBy: uuid("proposed_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "meeting_time_options_meeting_id_fkey",
      columns: [table.meetingId],
      foreignColumns: [clubMeetings.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "meeting_time_options_proposed_by_fkey",
      columns: [table.proposedBy],
      foreignColumns: [authUsers.id],
    }).onDelete("cascade"),
    uniqueIndex("meeting_time_options_meeting_time_unique").on(
      table.meetingId,
      table.startsAt,
    ),
  ],
);

export const meetingTimeVotes = pgTable(
  "meeting_time_votes",
  {
    optionId: uuid("option_id").notNull(),
    userId: uuid("user_id").notNull(),
  },
  (table) => [
    primaryKey({
      name: "meeting_time_votes_pkey",
      columns: [table.optionId, table.userId],
    }),
    foreignKey({
      name: "meeting_time_votes_option_id_fkey",
      columns: [table.optionId],
      foreignColumns: [meetingTimeOptions.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "meeting_time_votes_user_id_fkey",
      columns: [table.userId],
      foreignColumns: [authUsers.id],
    }).onDelete("cascade"),
  ],
);

// Meeting times suggested when a book poll is created. Voters tick every time
// they can make; the most ticks (earliest on a tie) is carried over to the
// winning book's meeting.
export const pollTimeOptions = pgTable(
  "poll_time_options",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pollId: uuid("poll_id").notNull(),
    startsAt: timestamp("starts_at", {
      withTimezone: true,
      mode: "string",
    }).notNull(),
  },
  (table) => [
    foreignKey({
      name: "poll_time_options_poll_id_fkey",
      columns: [table.pollId],
      foreignColumns: [polls.id],
    }).onDelete("cascade"),
    uniqueIndex("poll_time_options_poll_time_unique").on(
      table.pollId,
      table.startsAt,
    ),
  ],
);

export const pollTimeVotes = pgTable(
  "poll_time_votes",
  {
    participantId: uuid("participant_id").notNull(),
    timeOptionId: uuid("time_option_id").notNull(),
  },
  (table) => [
    primaryKey({
      name: "poll_time_votes_pkey",
      columns: [table.participantId, table.timeOptionId],
    }),
    foreignKey({
      name: "poll_time_votes_participant_id_fkey",
      columns: [table.participantId],
      foreignColumns: [pollParticipants.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "poll_time_votes_time_option_id_fkey",
      columns: [table.timeOptionId],
      foreignColumns: [pollTimeOptions.id],
    }).onDelete("cascade"),
  ],
);
