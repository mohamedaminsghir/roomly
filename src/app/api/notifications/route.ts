import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { listNotifications, unreadCount } from "@/lib/notification-service";

export const dynamic = "force-dynamic";

/** Polling endpoint for the notification bell (session required). */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const [items, unread] = await Promise.all([
    listNotifications(session.uid, 30),
    unreadCount(session.uid),
  ]);
  return NextResponse.json(
    { items, unread },
    { headers: { "Cache-Control": "no-store" } }
  );
}
