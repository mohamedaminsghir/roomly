import "server-only";
import { prisma } from "@/lib/prisma";
import type { Role } from "@/lib/constants";

/** Singleton settings row, created if missing. */
export async function getSettings() {
  let row = await prisma.settings.findUnique({ where: { id: "singleton" } });
  if (!row) {
    row = await prisma.settings.create({ data: { id: "singleton" } });
  }
  return row;
}

export async function organizationName(): Promise<string> {
  const settings = await getSettings();
  return settings.organizationName;
}

export async function listSecretaries() {
  return prisma.user.findMany({
    where: { role: "SECRETARY", isActive: true },
    select: { id: true, fullName: true, email: true },
    orderBy: { fullName: "asc" },
  });
}

export async function listEmployees() {
  return prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, fullName: true, email: true, role: true, department: true },
    orderBy: { fullName: "asc" },
  });
}

/** Rooms visible in selects, grouped by site. */
export async function roomsWithSite() {
  return prisma.room.findMany({
    where: { isActive: true },
    include: { site: true },
    orderBy: [{ site: { name: "asc" } }, { name: "asc" }],
  });
}

export async function dashboardStats(role: Role, uid: string) {
  const [rooms, activeUsers, pendingAll, totalBookings, approvedBookings] = await Promise.all([
    prisma.room.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isActive: true } }),
    prisma.booking.count({ where: { status: "PENDING" } }),
    prisma.booking.count(),
    prisma.booking.count({ where: { status: "APPROVED" } }),
  ]);

  let pendingForMe = pendingAll;
  if (role === "SECRETARY") {
    const myRooms = await prisma.room.findMany({
      where: { secretaryId: uid },
      select: { id: true },
    });
    pendingForMe = await prisma.booking.count({
      where: { status: "PENDING", roomId: { in: myRooms.map((r) => r.id) } },
    });
  } else if (role === "EMPLOYEE") {
    const [created, participating] = await Promise.all([
      prisma.booking.count({ where: { status: "PENDING", createdById: uid } }),
      prisma.booking.count({
        where: { status: "PENDING", participants: { some: { userId: uid } } },
      }),
    ]);
    pendingForMe = created + participating;
  }

  return { rooms, activeUsers, pendingAll, pendingForMe, totalBookings, approvedBookings };
}
