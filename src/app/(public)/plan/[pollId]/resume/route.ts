import { type NextRequest, NextResponse } from "next/server";
import { pollHasResumeKey } from "@/lib/polls/data";
import {
  hashToken,
  isToken,
  participantCookieName,
  participantCookieOptions,
} from "@/lib/polls/token";
import { isUuid } from "@/lib/uuid";

// Signs this browser in as the organizer from their private link, for example
// on a second device. Only resume keys are accepted, never cookie tokens.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ pollId: string }> },
) {
  const { pollId } = await params;
  if (!isUuid(pollId)) return new NextResponse(null, { status: 404 });

  const pollUrl = new URL(`/plan/${pollId}`, request.url);
  const response = NextResponse.redirect(pollUrl, 303);
  response.headers.set("Referrer-Policy", "no-referrer");
  const key = request.nextUrl.searchParams.get("k") ?? "";
  if (isToken(key) && (await pollHasResumeKey(pollId, hashToken(key)))) {
    response.cookies.set(
      participantCookieName(pollId),
      key,
      participantCookieOptions,
    );
  }
  return response;
}
