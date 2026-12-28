"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { markAllRead, markOneRead, deleteNotification } from "@/lib/notification-service";

export async function markAllReadAction(): Promise<void> {
  const session = await getSession();
  if (!session) return;
  await markAllRead(session.uid);
  revalidatePath("/", "layout");
}

export async function markOneReadAction(id: string): Promise<void> {
  const session = await getSession();
  if (!session) return;
  await markOneRead(session.uid, id);
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}

export async function deleteNotificationAction(id: string): Promise<void> {
  const session = await getSession();
  if (!session) return;
  await deleteNotification(session.uid, id);
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}
