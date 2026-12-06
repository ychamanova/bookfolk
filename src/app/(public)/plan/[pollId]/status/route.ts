import { NextResponse } from "next/server";
import { getPollVersion } from "@/lib/polls/data";
import { isUuid } from "@/lib/uuid";

// Polled by open-poll pages; one aggregate query instead of a full render.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ pollId: string }> },
) {
  const { pollId } = await params;
  const version = isUuid(pollId) ? await getPollVersion(pollId) : null;
  if (!version) return new NextResponse(null, { status: 404 });
  return NextResponse.json(
    { version },
    { headers: { "Cache-Control": "no-store" } },
  );
}
