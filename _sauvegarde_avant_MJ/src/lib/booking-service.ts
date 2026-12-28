import "server-only";
import { prisma } from "@/lib/prisma";
import { hhmmToMinutes } from "@/lib/constants";
import { bookingEndAsDate, bookingStartAsDate, todayISO } from "@/lib/utils";
import { getSettings } from "@/lib/settings-service";

export type BookingWithRelations = Awaited<ReturnType<typeof getBookingWithRelations>>;

export async function getBookingWithRelations(id: string) {
  return prisma.booking.findUnique({
    where: { id },
    include: {
      room: { include: { site: true } },
      createdBy: { select: { id: true, fullName: true, email: true } },
      decidedBy: { select: { id: true, fullName: true } },
      participants: { include: { user: { select: { id: true, fullName: true } } } },
    },
  });
}

/** Interval overlap test: [aStart, aEnd) vs [bStart, bEnd) */
export function isOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** Find an APPROVED booking that overlaps the given slot. */
export async function findConflict(
  roomId: string,
  date: string,
  start: string,
  end: string,
  excludeBookingId?: string
) {
  const s = hhmmToMinutes(start);
  const e = hhmmToMinutes(end);
  const candidates = await prisma.booking.findMany({
    where: {
      roomId,
      date,
      status: "APPROVED",
      ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
    },
    select: { id: true, title: true, startTime: true, endTime: true },
  });
  return (
    candidates.find((b) => isOverlap(s, e, hhmmToMinutes(b.startTime), hhmmToMinutes(b.endTime))) ??
    null
  );
}

export async function findConflictDetailed(
  roomId: string,
  date: string,
  start: string,
  end: string,
  excludeBookingId?: string
) {
  const conflict = await findConflict(roomId, date, start, end, excludeBookingId);
  if (!conflict) return null;
  return {
    title: conflict.title,
    start: conflict.startTime,
    end: conflict.endTime,
  };
}

/** Validate booking time rules against settings. Returns an error key or null. */
export async function validateBookingRules(
  date: string,
  start: string,
  end: string
): Promise<string | null> {
  const s = hhmmToMinutes(start);
  const e = hhmmToMinutes(end);
  if (e <= s) return "invalidTime";

  const settings = await getSettings();
  if (e - s < settings.minBookingMinutes) return "durationTooShort";

  if (date < todayISO()) return "pastDate";

  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + settings.maxAdvanceDays);
  const maxISO = `${maxDate.getFullYear()}-${String(maxDate.getMonth() + 1).padStart(2, "0")}-${String(
    maxDate.getDate()
  ).padStart(2, "0")}`;
  if (date > maxISO) return "tooFarAhead";

  return null;
}

/** Can the current user cancel this booking? (creator or admin, before deadline) */
export function canCancel(
  booking: { date: string; startTime: string; createdById: string },
  uid: string,
  role: string,
  deadlineHours: number
): boolean {
  if (role === "ADMIN") {
    // Admins can always cancel — they own the whole platform.
    return true;
  }
  if (booking.createdById !== uid) return false;
  const start = bookingStartAsDate(booking.date, booking.startTime);
  return Date.now() < start.getTime() - deadlineHours * 3600_000;
}

/** Rating unlock: a meeting is rateable `ratingLockHours` after its end. */
export function isRateable(booking: { date: string; endTime: string }, lockHours: number): boolean {
  const end = bookingEndAsDate(booking.date, booking.endTime);
  return Date.now() >= end.getTime() + lockHours * 3600_000;
}

/** "Today" schedule for a room (approved bookings). */
export async function roomScheduleToday(roomId: string) {
  const today = todayISO();
  return prisma.booking.findMany({
    where: { roomId, date: today, status: "APPROVED" },
    orderBy: { startTime: "asc" },
  });
}

/** Occupancy ratio for a room today (approved minutes / open minutes). */
export async function roomOccupancyToday(roomId: string) {
  const [schedule, settings] = await Promise.all([
    roomScheduleToday(roomId),
    getSettings(),
  ]);
  const openMinutes = 20 * 60 - 8 * 60; // 08:00 → 20:00
  let busy = 0;
  for (const b of schedule) {
    busy += hhmmToMinutes(b.endTime) - hhmmToMinutes(b.startTime);
  }
  return { busy, openMinutes, ratio: Math.min(1, busy / openMinutes), settings };
}

/** Bookings a user may see: own bookings (EMPLOYEE), rooms' bookings (SECRETARY), all (ADMIN). */
export async function bookingsVisibleTo(role: Role_, uid: string) {
  if (role === "ADMIN") {
    return prisma.booking.findMany({
      include: listInclude,
      orderBy: [{ date: "desc" }, { startTime: "asc" }],
    });
  }
  if (role === "SECRETARY") {
    return prisma.booking.findMany({
      where: { OR: [{ createdById: uid }, { room: { secretaryId: uid } }] },
      include: listInclude,
      orderBy: [{ date: "desc" }, { startTime: "asc" }],
    });
  }
  return prisma.booking.findMany({
    where: { OR: [{ createdById: uid }, { participants: { some: { userId: uid } } }] },
    include: listInclude,
    orderBy: [{ date: "desc" }, { startTime: "asc" }],
  });
}

type Role_ = "ADMIN" | "SECRETARY" | "EMPLOYEE";

const listInclude = {
  room: { include: { site: true } },
  createdBy: { select: { id: true, fullName: true, email: true } },
  decidedBy: { select: { id: true, fullName: true } },
  participants: { include: { user: { select: { id: true, fullName: true } } } },
  rating: { select: { id: true } },
} as const;
