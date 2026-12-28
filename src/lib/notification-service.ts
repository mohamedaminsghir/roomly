import "server-only";
import { prisma } from "@/lib/prisma";

type NotifyInput = {
  userIds: string[];
  title: string;
  body: string;
  type: string;
  link?: string;
};

/** Create notifications for several users at once (duplicates removed). */
export async function notifyUsers({ userIds, title, body, type, link }: NotifyInput) {
  const unique = Array.from(new Set(userIds)).filter(Boolean);
  if (unique.length === 0) return;
  await prisma.notification.createMany({
    data: unique.map((userId) => ({ userId, title, body, type, link: link ?? null })),
  });
}

export async function unreadCount(userId: string) {
  return prisma.notification.count({ where: { userId, isRead: false } });
}

export async function listNotifications(userId: string, limit = 30) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function markAllRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
}

export async function markOneRead(userId: string, id: string) {
  await prisma.notification.updateMany({
    where: { id, userId },
    data: { isRead: true },
  });
}

export async function deleteNotification(userId: string, id: string) {
  await prisma.notification.deleteMany({ where: { id, userId } });
}
