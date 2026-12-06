import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

// Each participant holds a random token in an httpOnly cookie. Only its
// SHA-256 hash is stored, so a database leak can't be replayed as cookies.
export const newToken = () => randomBytes(32).toString("base64url");

export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
export const isToken = (value: string) => TOKEN_PATTERN.test(value);

export const participantCookieName = (pollId: string) => `bf_poll_${pollId}`;
export const RETURN_POLL_COOKIE = "bf_return_poll";

export const participantCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/plan",
  maxAge: 60 * 60 * 24 * 90,
} as const;

export const returnPollCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60,
} as const;

// Readable from Server Components, Server Actions and Route Handlers.
export async function getParticipantTokenHash(pollId: string) {
  const token = (await cookies()).get(participantCookieName(pollId))?.value;
  return token && isToken(token) ? hashToken(token) : null;
}

export async function setParticipantCookie(pollId: string, token: string) {
  (await cookies()).set(
    participantCookieName(pollId),
    token,
    participantCookieOptions,
  );
}
