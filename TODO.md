# bookfolk to-do

Open items to come back to. Last updated 2026-12-07.

## Before shipping

- [ ] **Apply `drizzle/0005`–`0010` to test and main** (done on dev, 2026-12-07). 0010 adds `poll_time_options` and `poll_time_votes` for meeting times on book polls. 0009 adds `meeting_time_options`, `meeting_time_votes` and `club_meetings.time_locked` for voting on meeting times. 0006 adds `shelf_books.takeaway_saved_at` (takeaway date stamp); 0007 adds `club_meetings`, `meeting_rsvps` and `meeting_entries`; 0008 moves book details onto `club_meetings` (a club can plan several books) and drops 0005's `book_clubs.picked_*` columns. Club, book and meeting pages error until they're applied.
- [ ] **Apply the shelf migration to main.** `drizzle/0004_shelf.sql` (`shelf_books`, `shelf_notes`) is on the Neon **dev** branch only. It isn't on `test` or `main`. Run `npm run db:migrate` with `.env.local` pointed at main. The main URL is saved in `.env.local.main-backup`; restore it afterwards.
- [ ] **Click through the signed-in screens in a browser.** None of these have been checked visually:
  - [ ] Page header on every signed-in page (Your clubs, a club page, Invited, New club, Account, My shelf): centred title between the ruled lines, back link top left, buttons (e.g. "Plan your next read") top right on the title's row and on their own row on phones. Check long club names at medium widths.
  - [ ] Book page: the framed banner (curls line up with the frame, sage-butter `--meadow` fill, shadow), the full-width cover (and that it's capped on phones), and the full-width layout on wide screens.
  - [ ] Page background gradient and the translucent sidebar/mobile header, in light and dark mode.
  - [ ] Sidebar: the serif logo goes to `/`, "My shelf" appears, and selected/hover states use `#ecebe7`. Also check the mobile drawer.
  - [ ] Pink buttons: rounded-corner shape and the even inner/outer shadow.
  - [ ] Club page "Our books": the owner adds books with "Add a book" (search or type a title), and several can be planned at once. Each one shows its meeting date/place, opens its own meeting page, and lands on every member's shelf as Reading ("Want to read" moves to Reading; existing Reading/Read entries are left alone). Adding the same book twice doesn't duplicate it. "Delete" (owner) asks first, then removes the book and its meeting but leaves shelves alone.
  - [ ] A closed poll's winner shows as "The poll picked" until the owner clicks "Plan a meeting", which adds it to Our books and opens its meeting page.
  - [ ] "Add to calendar" on a dated meeting: Google opens a pre-filled event in a new tab; "Apple / Outlook (.ics)" downloads a file that opens in Calendar. Check the time is right in each.
  - [ ] Delete a poll: the organizer sees "Delete poll" on the poll page (open or closed), and the club owner gets a trash icon on the club page's poll cards. It asks first, then removes the poll and returns to the club (or `/plan`).
  - [ ] Times on book polls: when creating a poll (`/plan`), add up to 8 suggested times; voters tick every time they can make; after closing, "Meeting time" shows counts and the chosen time. When the owner clicks "Plan a meeting" for the winner, the meeting starts on that time and carries over the times and signed-in voters' ticks.
  - [ ] Time voting on the meeting page: anyone proposes times (proposing also votes), marks every time they can make, and removes their own proposals (owner can remove any). With no hand-set time, the meeting time follows the leader (most votes, earliest on a tie) and shows "chosen by vote". If the owner sets a time, it sticks; "Use the leading time instead" switches back. Clearing the date also switches back.
  - [ ] Meeting page (click a book under Our books): owner sets date/time and place; everyone answers going / can't make it and sees who's coming; anyone adds discussion questions and what they're bringing; you can remove your own entries and the owner can remove any. Check dates show in your own time zone.
  - [ ] Club page: "Plan your next read" (owner only), the open-poll card (now a plain card), the bigger dot in "Your club · Owner", "Rename book club" in the `⋯` menu, and keyboard/focus behavior in the menu.
  - [ ] Shelf: add a book, the cards, remove a book.
  - [ ] Book page status card auto-saves: status and stars save on click (including clearing a rating), page numbers after a pause or on leaving the field, "Saving…/Saved." top right, errors at the bottom.
  - [ ] Book page tabs (Your takeaway / Notes / Quotes): switching, keyboard, add and delete notes and quotes in their own tabs.
  - [ ] Takeaway date: today's date (e.g. "7 Dec, '26") shows top right when you're not editing; saving adds a "— date" stamp one line under the text, and saving again updates it. Clicking anywhere in the panel puts the cursor in the text.
  - [ ] Takeaway: click in to edit, Save/Cancel appear at the top once changed, the handwriting font and ruled lines line up with the text, no stray top line, box fills the column and grows as you type.
  - [ ] `/design-system` matches the reference image.
- [ ] **Run the full club-poll flow on dev with two browsers:**
  - [ ] The owner starts a poll from the club page.
  - [ ] A member sees the card, votes as themselves, and their vote follows them to another device.
  - [ ] The owner closes it from any signed-in device.
  - [ ] The winner shows as "Now reading".
  - [ ] An anonymous voter signs in and joins *this* club, not a new one.
- [ ] **Run the logged-out `/plan` flow end to end:** plan, vote, close, sign up or sign in, then the new club gets the poll/club name.

## Bugs and known issues

- [ ] **Someone who left a club can rejoin by replaying an old invite.** `leaveBookClub` only deletes the membership row, and `acceptBookClubInvitation` lets an accepted invitation be accepted again. In one transaction, also delete that user's accepted invitations for the club (`src/lib/book-clubs.ts`).
- [ ] **The poll button says "Sign in" but opens sign-up.** In `src/app/(public)/plan/[pollId]/page.tsx`, "Sign in to start the club" and "Sign in to join" go to `/signup?from=plan`. Either relabel them ("Continue to start the club") or point them at sign-in.
- [ ] **`npm run test:invitations` has a stale assertion** at line 110. It expects `getPendingInvitationCount(unverified) === 1`, but the code only counts invites for verified users. Fix it, then add a test for a successful leave.
- [ ] **Owner wording when a club poll closes.** The owner sees "Your book club is ready." Something like "The winner is now your club's next read" fits better.

## Tests and verification owed

- [ ] Set `TEST_DATABASE_URL` (the Neon `test` branch) in `.env.local`, apply migrations 0002–0004 to `test`, then run `npm run test:polls` and `npm run test:invitations`.
- [ ] Add DB tests for the new poll behavior:
  - [ ] Club polls: `createPoll` with a club, and claim joins the existing club.
  - [ ] Signed-in voting: a ballot is stored on the account, and an anonymous ballot moves onto the account.
  - [ ] An organizer closes a poll by account, not cookie.
  - [ ] `getOpenPollsForClub`.
- [ ] Add a DB test for `addClubBook`: no duplicate club books, every member gets a Reading shelf entry without duplicates, and "Want to read" moves to Reading.
- [ ] Add DB tests for poll times: ballots only store this poll's time ids, re-voting replaces ticks, and `seedMeetingTimesFromPoll` skips meetings that already have times or a hand-set time.
- [ ] Add DB tests for time voting: the leader becomes `starts_at` only while `time_locked` is false, ties go to the earliest time, and removing the leader moves to the next.
- [ ] Add DB tests for meetings: `deleteClubBook` removes RSVPs and entries, meetings can't be reached through another club's id, RSVP upsert, only the owner sets details (checked in the action), and entry removal is limited to your own unless you're the owner.
- [ ] Add DB tests for the shelf:
  - [ ] Owner scoping, so a guessed id can't open someone else's book.
  - [ ] Adding a duplicate Open Library book returns the existing one.
  - [ ] Note deletion is limited to your own books.

## Decisions to make

- [ ] **Club polls are owner-only.** Should members be allowed to start one? Anyone who votes and signs in joins the club, which is why it's owner-only.
- [ ] **Notifications for club polls.** Members only see the card on the club page. Do we want email, or a badge in the sidebar?
- [ ] **Star colour.** Ratings use amber, which isn't in the Reading Room palette. The alternative is Butter with an Ink outline.
- [ ] **Is `/design-system` public?** Anyone can open it. Keep it, hide it in production, or move it behind sign-in.
- [ ] **Cool-toned leftovers.** The border is `#e5e8ed`, and dark mode `--paper` is `#23253a`. Switch them to neutral or warm greys to match `#fbfbfb` and `#ecebe7`?
- [ ] **Faint surfaces on white cards.** Paper (`#fbfbfb`) is nearly invisible there, for example the design-system hero panel. Give those a slightly darker tint?

## Shelf: next steps

- [ ] Edit a saved note or quote. Today you can only add or delete them; there's no update action.

- [ ] Add a closed poll's winner to the club's books automatically (today the owner clicks "Plan a meeting"). That also puts it on members' shelves via `addClubBook`.
- [ ] Resurface one old note or quote on the signed-in home page.
- [ ] Tags on notes, plus search across all notes (Postgres full-text search).
- [ ] Notes per chapter, plus a "share with club" toggle (spoiler-safe club notes).
- [ ] A reading timeline and year in review.
- [ ] Export notes to Markdown.

## Cleanup (skipped in the last simplify pass)

- [ ] One helper for the repeated setup in the six shelf actions (`src/app/(signed-in)/shelf/actions.ts`): user, `bookId` check, try/catch, refresh.
- [ ] A generic `ActionFormDialog`. `rename-club-dialog.tsx` and `invite-member-dialog.tsx` are nearly the same.
- [ ] Combine `AppPage` and `PageContainer`, or retire `PageContainer` on signed-in pages.
- [ ] Dark theme: use `var(--ink)` instead of the repeated `#f3f7fa`/`#1b1a2e`, and add an `--ink-inverse` token.
- [ ] `addShelfNote`: one SQL statement instead of a transaction (fewer round trips on Neon).
- [ ] Skip the auth lookup on anonymous votes when there's no session cookie (`getActionPollAccount` in poll actions).
- [ ] Optional: clear `requested.current` in `club-menu.tsx` when the menu closes without a choice, and make `UUID_PATTERN` private in `src/lib/uuid.ts`.

## Design system follow-ups

- [ ] Extract `Dialog`/`Sheet`, and add `Alert`, `Label` and `Select` components.
- [ ] Add an `aria-invalid` style to `Input` and `Textarea`.
- [ ] Missing tokens: overlay, shadow, motion, type scale.
- [ ] Write `docs/design-system.md` (palette including `--meadow`, type including the `font-hand` handwriting font, components, the `TitlePlaque` header and when to use `framed`, the `notebook-lines` utility).
- [ ] Bring the public pages (sign in, sign up, `/plan`, poll pages) up to the Reading Room style. They still use the older centered `PageContainer` look.

## Landing page

- [ ] Replace the "Coming soon" placeholders in Bookish events and From the reading room (`EVENT_PLACEHOLDERS` / `ARTICLE_PLACEHOLDERS` in `src/app/(public)/page.tsx`) with real events and articles.
- [ ] Rewrite the footer's "About us" draft in your own words (`src/components/nav/site-footer.tsx`).
- [ ] Add a "find local bookshops" section (skipped for now; options were a nearby map from OpenStreetMap, or search links to Bookshop.org / Google Maps).

## Feature ideas (from brainstorming)

- [ ] Let the owner set an end time (calendar events assume two hours), and update calendars when the date changes (today people re-add the event).
- [ ] Reading pace check-ins on the club page.
- [ ] A nominations shelf that becomes a poll in one click.
- [ ] Spoiler-safe chapter notes for clubs, plus a weekly "What's staying with you?" prompt.
- [ ] A discussion question deck, with a one-question-at-a-time host mode.
- [ ] A club bookshelf/history, and library card stamps for meetings.
- [ ] "Find it near you" links (Libby/WorldCat, used bookshops).
- [ ] An Open Graph share image for poll links.
