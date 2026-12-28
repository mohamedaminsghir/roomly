import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { findConflictDetailed } from "@/lib/booking-service";

export const dynamic = "force-dynamic";

/**
 * Live availability check used by the booking form.
 * GET /api/availability?roomId=..&date=YYYY-MM-DD&start=HH:MM&end=HH:MM
 */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const sp = req.nextUrl.searchParams;
  const roomId = sp.get("roomId") ?? "";
  const date = sp.get("date") ?? "";
  const start = sp.get("start") ?? "";
  const end = sp.get("end") ?? "";

  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const timeOk = /^([01]\d|2[0-3]):[0-5]\d$/.test(start) && /^([01]\d|2[0-3]):[0-5]\d$/.test(end);
  if (!roomId || !dateOk || !timeOk || start >= end) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const conflict = await findConflictDetailed(roomId, date, start, end);
  return NextResponse.json(
    { conflict: !!conflict, booking: conflict },
    { headers: { "Cache-Control": "no-store" } }
  );
}
