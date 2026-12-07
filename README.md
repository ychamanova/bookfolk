<div align="center">

# 📚 bookfolk

### Pick a book. Connect with others.

A place to organize your book club. Then take it offline.

![Status](https://img.shields.io/badge/status-work%20in%20progress-orange)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?logo=tailwindcss&logoColor=white)
![Neon](https://img.shields.io/badge/Neon-Postgres-00E599?logo=postgresql&logoColor=white)

</div>

---

## ✨ What it does

- **🗳️ Plan your next read** — pick a few books, share a link, and let friends score them. No account needed to vote.
- **👥 Book clubs** — create a club, invite members by email, and keep everyone in one place.
- **💌 Invitations** — invitees find pending invites under **Invited** in the sidebar, verify their email, and join. Invites work even before someone signs up.
- **📖 Your shelf** — keep track of the books you're reading and have read.

## 🧰 Stack

| Layer | Tech |
| --- | --- |
| Framework | [Next.js](https://nextjs.org) (App Router) + React 19 |
| Styling | [Tailwind CSS](https://tailwindcss.com) 4, Base UI, Hugeicons |
| Database | [Neon](https://neon.tech) Postgres, via the Vercel Marketplace |
| Auth | Neon Auth (email OTP) |
| ORM | [Drizzle ORM](https://orm.drizzle.team) + `pg` |
| Tooling | Biome, Vitest, Testing Library |

## 🚀 Getting started

```bash
git clone https://github.com/ychamanova/bookfolk.git
cd bookfolk
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You'll need a `.env.local` with `DATABASE_URL` and your Neon Auth settings.

## 📜 Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build and serve |
| `npm test` | Unit and component tests (no secrets needed) |
| `npm run lint` / `npm run format` | Biome lint and format |
| `npm run typecheck` | TypeScript check |
| `npm run db:generate` / `db:migrate` | Generate and apply Drizzle migrations |
| `npm run db:studio` | Open Drizzle Studio |

## 🛠️ Developer notes

### Database migrations

Application queries use Drizzle ORM with a shared `pg` connection pool. Table
definitions live in `src/lib/db/schema.ts`. Neon Auth owns `neon_auth`; the app
only maps the user fields it reads, and Drizzle migrations do not manage auth.

After editing the application schema:

```bash
npm run db:generate -- --name=describe_change
# Review the generated SQL in drizzle/ before applying it.
npm run db:migrate
```

The migration command uses `DATABASE_URL_UNPOOLED` when provided, otherwise the
direct host derived from `DATABASE_URL`. Applied migrations are recorded in
`drizzle.__drizzle_migrations`. `npm run db:studio` opens Drizzle Studio.

The initial Drizzle migration adopts the existing tables with `IF NOT EXISTS`,
preserving existing records and constraints. It also supports fresh databases
after Neon Auth has been enabled. The old `migrations/` SQL (now removed) and `app_migrations`
table are historical; the migration command now uses `drizzle/` exclusively.

Test migrations on an isolated Neon branch before applying them to the app's
database. Existing club owners remain in `book_clubs.owner_id`; accepted members
and invitations are stored in `book_club_members` and `book_club_invitations`.

### Tests

Run `npm test` for the unit and component tests (Vitest + Testing Library).
They mock the database and auth, so they need no secrets.

### Invitation checks

Run `npm run test:invitations` with `TEST_DATABASE_URL` set to a migrated, isolated
Neon branch. The script refuses the app's configured database host, creates
disposable fixtures, and cleans them up afterward.

Owners invite by email through the club's three-dot button. Recipients find
invitations under **Invited** in the sidebar, verify their email if needed, and accept
to join as a member. Invitations also work before the recipient signs up.
Invitation emails are not sent; the verification form uses the existing Neon
Auth email OTP service.

### Server authentication

Pages, layouts, and Server Components read sessions with `getSession()` from
`src/lib/auth/server.ts` (or `requireUser()` from `src/lib/auth/session.ts`). This reader validates sessions without writing cookies
and deduplicates reads within each render. Use `auth` from the same module in
sign-in/sign-out actions, Route Handlers, and the auth proxy, where cookie writes
are allowed. Actions that create clubs or invitations or accept invitations use
`getActionSession()` to revalidate the session upstream before writing data. The
proxy handles session renewal for protected pages.

Run `npm run test:auth` to check session-cache expiration and the read-only render
boundary. These checks use mocked auth responses and need no database or secrets.

---

<div align="center"><sub>Made with ☕ and too many books.</sub></div>
