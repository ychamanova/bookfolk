import "server-only";

import {
  and,
  count,
  desc,
  eq,
  exists,
  or,
  type SQLWrapper,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { authUsers } from "@/lib/db/auth-schema";
import {
  bookClubs,
  bookClubInvitations as invitations,
  bookClubMembers as members,
} from "@/lib/db/schema";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { isUuid } from "@/lib/uuid";

export type ClubRole = "owner" | "member";

const normalizedEmail = (email: SQLWrapper) =>
  sql<string>`lower(btrim(${email}))`;

const roleOf = (userId: string) =>
  sql<ClubRole>`case when ${bookClubs.ownerId} = ${userId} then 'owner' else 'member' end`;

// Clubs the user owns or has joined.
function isAccessibleBy(userId: string) {
  return or(
    eq(bookClubs.ownerId, userId),
    exists(
      db
        .select()
        .from(members)
        .where(
          and(eq(members.clubId, bookClubs.id), eq(members.userId, userId)),
        ),
    ),
  );
}

// Joins each invitation to the account its email was sent to.
const toInvitee = eq(
  invitations.inviteeEmail,
  normalizedEmail(authUsers.email),
);

// Unverified users see no invitations: they haven't proven they own the email.
function isPendingFor(userId: string) {
  return and(
    eq(authUsers.id, userId),
    eq(authUsers.emailVerified, true),
    eq(invitations.status, "pending"),
  );
}

export async function getBookClubsForUser(userId: string) {
  return db
    .select({ id: bookClubs.id, name: bookClubs.name, role: roleOf(userId) })
    .from(bookClubs)
    .where(isAccessibleBy(userId))
    .orderBy(desc(bookClubs.createdAt));
}

export async function getBookClubForUser(userId: string, clubId: string) {
  const [club] = await db
    .select({ id: bookClubs.id, name: bookClubs.name, role: roleOf(userId) })
    .from(bookClubs)
    .where(and(eq(bookClubs.id, clubId), isAccessibleBy(userId)));
  return club ?? null;
}

// The club, if this user owns it; null for members, strangers and bad ids.
export async function getOwnedBookClub(userId: string, clubId: string) {
  if (!isUuid(clubId)) return null;
  const club = await getBookClubForUser(userId, clubId);
  return club?.role === "owner" ? club : null;
}

export async function hasBookClubs(userId: string) {
  const [club] = await db
    .select({ id: bookClubs.id })
    .from(bookClubs)
    .where(isAccessibleBy(userId))
    .limit(1);
  return Boolean(club);
}

export async function getInvitationsForUser(userId: string) {
  const inviter = alias(authUsers, "inviter");
  return db
    .select({
      id: invitations.id,
      clubName: bookClubs.name,
      invitedByName: inviter.name,
    })
    .from(invitations)
    .innerJoin(authUsers, toInvitee)
    .innerJoin(bookClubs, eq(bookClubs.id, invitations.clubId))
    .innerJoin(inviter, eq(inviter.id, invitations.invitedBy))
    .where(isPendingFor(userId))
    .orderBy(desc(invitations.createdAt));
}

export async function getPendingInvitationCount(userId: string) {
  const [row] = await db
    .select({ count: count() })
    .from(invitations)
    .innerJoin(authUsers, toInvitee)
    .where(isPendingFor(userId));
  return row?.count ?? 0;
}

export async function isEmailVerified(userId: string) {
  const [user] = await db
    .select({ verified: authUsers.emailVerified })
    .from(authUsers)
    .where(eq(authUsers.id, userId));
  return user?.verified === true;
}

export async function inviteToBookClub(
  ownerId: string,
  clubId: string,
  rawEmail: string,
): Promise<{ success?: true; error?: string }> {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) return { error: "Enter a valid email address." };

  return db.transaction(async (tx) => {
    // Lock the club while checking ownership and inserting the invitation.
    // The partial unique index also protects against duplicate requests.
    const [club] = await tx
      .select({ id: bookClubs.id })
      .from(bookClubs)
      .where(and(eq(bookClubs.id, clubId), eq(bookClubs.ownerId, ownerId)))
      .for("update");
    if (!club) return { error: "Only the club owner can invite members." };

    const [owner] = await tx
      .select({ email: authUsers.email })
      .from(authUsers)
      .where(eq(authUsers.id, ownerId));
    if (!owner || normalizeEmail(owner.email) === email) {
      return { error: "You own this club already." };
    }

    const [existingMember] = await tx
      .select({ userId: members.userId })
      .from(members)
      .innerJoin(authUsers, eq(authUsers.id, members.userId))
      .where(
        and(
          eq(members.clubId, clubId),
          eq(normalizedEmail(authUsers.email), email),
        ),
      )
      .limit(1);
    if (existingMember) {
      return { error: "This person is already a member of the club." };
    }

    const [created] = await tx
      .insert(invitations)
      .values({ clubId, invitedBy: ownerId, inviteeEmail: email })
      .onConflictDoNothing({
        target: [invitations.clubId, invitations.inviteeEmail],
        where: sql`${invitations.status} = 'pending'`,
      })
      .returning({ id: invitations.id });
    return created
      ? { success: true }
      : { error: "This address has already been invited." };
  });
}

// Returns the club id, or null if the user can't accept this invitation.
export async function acceptBookClubInvitation(
  userId: string,
  invitationId: string,
): Promise<string | null> {
  return db.transaction(async (tx) => {
    // Updating the invitation locks the row until membership is committed.
    // Only its verified recipient can claim it or retry a previous acceptance.
    const [accepted] = await tx
      .update(invitations)
      .set({
        status: "accepted",
        acceptedAt: sql`coalesce(${invitations.acceptedAt}, now())`,
        acceptedBy: authUsers.id,
      })
      .from(authUsers)
      .where(
        and(
          eq(invitations.id, invitationId),
          eq(authUsers.id, userId),
          eq(authUsers.emailVerified, true),
          toInvitee,
          or(
            eq(invitations.status, "pending"),
            eq(invitations.acceptedBy, authUsers.id),
          ),
        ),
      )
      .returning({ clubId: invitations.clubId });

    if (!accepted) return null;
    await tx
      .insert(members)
      .values({ clubId: accepted.clubId, userId })
      .onConflictDoNothing();
    return accepted.clubId;
  });
}

export async function createBookClubForUser(ownerId: string, name: string) {
  const [club] = await db
    .insert(bookClubs)
    .values({ name, ownerId })
    .returning({ id: bookClubs.id });
  if (!club) throw new Error("Book club insert returned no row");
  return club.id;
}

// Members and invitations are removed by the ON DELETE CASCADE foreign keys.
// Only the owner can rename. Returns false if the club isn't theirs.
export async function renameBookClub(
  ownerId: string,
  clubId: string,
  name: string,
) {
  const renamed = await db
    .update(bookClubs)
    .set({ name })
    .where(and(eq(bookClubs.id, clubId), eq(bookClubs.ownerId, ownerId)))
    .returning({ id: bookClubs.id });
  return renamed.length > 0;
}

export async function deleteBookClub(ownerId: string, clubId: string) {
  const deleted = await db
    .delete(bookClubs)
    .where(and(eq(bookClubs.id, clubId), eq(bookClubs.ownerId, ownerId)))
    .returning({ id: bookClubs.id });
  return deleted.length > 0;
}

// Owners leave by deleting the club, so only plain members can leave.
export async function leaveBookClub(userId: string, clubId: string) {
  const left = await db
    .delete(members)
    .where(and(eq(members.clubId, clubId), eq(members.userId, userId)))
    .returning({ clubId: members.clubId });
  return left.length > 0;
}
