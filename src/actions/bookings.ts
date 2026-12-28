"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getFreshSession, getSession } from "@/lib/auth/session";
import { allowBookingCreation } from "@/lib/auth/rate-limit";
import { createSchema } from "@/lib/schemas";
import {
  findConflict,
  validateBookingRules,
  canCancel,
  getBookingWithRelations,
} from "@/lib/booking-service";
import { getSettings } from "@/lib/settings-service";
import { notifyUsers } from "@/lib/notification-service";
import { getDictionary } from "@/lib/i18n";
import type { BookingStatus } from "@/lib/constants";
import { formatTime12, formatDateTime } from "@/lib/utils";

export type ActionResult = { ok: boolean; message: string; id?: string };

// ---------------------------------------------------------------------------
// Create a booking request (schema: src/lib/schemas.ts — shared with tests)
// ---------------------------------------------------------------------------

export async function createBookingAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  // Fresh check: a ghost/deactivated user (DB reset) gets logged out instead
  // of a mid-action foreign-key error.
  const session = await getFreshSession();
  const { dict } = await getDictionary();
  if (!session) return { ok: false, message: dict.errors.unauthorized };

  const parsed = createSchema.safeParse({
    title: formData.get("title"),
    roomId: formData.get("roomId"),
    date: formData.get("date"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    purpose: formData.get("purpose") || undefined,
    participants: formData.getAll("participants"),
  });
  if (!parsed.success) return { ok: false, message: dict.errors.validation };
  const data = parsed.data;

  // Anti-flood: a compromised employee account scripting booking spam is
  // capped at 10 submissions per hour (see rate-limit.ts).
  if (!allowBookingCreation(session.uid)) {
    return { ok: false, message: dict.errors.rateLimited };
  }

  // Validation of business rules (time, duration, lead time)
  const ruleError = await validateBookingRules(data.date, data.startTime, data.endTime);
  if (ruleError === "invalidTime") return { ok: false, message: dict.errors.invalidTime };
  if (ruleError === "durationTooShort") {
    const settings = await getSettings();
    return {
      ok: false,
      message: dict.errors.durationTooShort.replace("{minutes}", String(settings.minBookingMinutes)),
    };
  }
  if (ruleError === "pastDate") return { ok: false, message: dict.errors.pastDate };
  if (ruleError === "tooFarAhead") return { ok: false, message: dict.errors.tooFarAhead };

  const room = await prisma.room.findUnique({ where: { id: data.roomId }, include: { site: true } });
  if (!room || !room.isActive) return { ok: false, message: dict.errors.roomRequired };

  // Conflict control (server-side, authoritative)
  const conflict = await findConflict(data.roomId, data.date, data.startTime, data.endTime);
  if (conflict) {
    return {
      ok: false,
      message: `${dict.bookings.conflict} — ${dict.bookings.conflictBody
        .replace("{title}", conflict.title)
        .replace("{start}", formatTime12(conflict.startTime, "fr"))
        .replace("{end}", formatTime12(conflict.endTime, "fr"))}`,
    };
  }

  // Participants must be active users and exclude the creator
  const participantIds = Array.from(new Set(data.participants)).filter((id) => id !== session.uid);

  const booking = await prisma.booking.create({
    data: {
      title: data.title,
      roomId: data.roomId,
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      purpose: data.purpose || null,
      createdById: session.uid,
      status: "PENDING",
      participants: {
        create: participantIds.map((userId) => ({ userId })),
      },
    },
  });

  // Notify the secretary in charge of the room (or admins when unassigned)
  const targets =
    room.secretaryId != null
      ? [room.secretaryId]
      : (
          await prisma.user.findMany({
            where: { role: "ADMIN", isActive: true },
            select: { id: true },
          })
        ).map((u) => u.id);

  await notifyUsers({
    userIds: targets,
    title: dict.notifications.newRequest,
    body: `${data.title} — ${room.name}, ${data.date} ${data.startTime}`,
    type: "info",
    link: "/approvals",
  });

  revalidatePath("/bookings");
  revalidatePath("/approvals");
  revalidatePath("/dashboard");
  revalidatePath("/calendar");

  return { ok: true, message: dict.bookings.submitted, id: booking.id };
}

// ---------------------------------------------------------------------------
// Cancel a booking (creator or admin, before the deadline)
// ---------------------------------------------------------------------------
export async function cancelBookingAction(id: string): Promise<ActionResult> {
  const session = await getSession();
  const { locale, dict } = await getDictionary();
  if (!session) return { ok: false, message: dict.errors.unauthorized };

  const booking = await getBookingWithRelations(id);
  if (!booking) return { ok: false, message: dict.errors.notFound };
  if (booking.status !== "APPROVED" && booking.status !== "PENDING") {
    return { ok: false, message: dict.errors.generic };
  }

  const settings = await getSettings();
  if (
    !canCancel(
      { date: booking.date, startTime: booking.startTime, createdById: booking.createdById },
      session.uid,
      session.role,
      settings.cancellationDeadlineHours
    )
  ) {
    return {
      ok: false,
      message: dict.bookings.cancelTooLate.replace(
        "{hours}",
        String(settings.cancellationDeadlineHours)
      ),
    };
  }

  await prisma.booking.update({
    where: { id },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });

  const involved = [
    booking.createdById,
    ...booking.participants.map((p) => p.user.id),
  ].filter((uid) => uid !== session.uid);
  await notifyUsers({
    userIds: involved,
    title: dict.bookings.statusCancelled,
    body: `${booking.title} — ${booking.room.name}`,
    type: "booking_cancelled",
    link: "/bookings",
  });

  revalidatePath("/bookings");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  revalidatePath("/approvals");
  return { ok: true, message: dict.common.cancel };
}

// ---------------------------------------------------------------------------
// Decide a booking (SECRETARY for assigned rooms / ADMIN for everything)
// ---------------------------------------------------------------------------
const decideSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["APPROVED", "REJECTED"]),
  motif: z.string().trim().max(300).optional().or(z.literal("")),
});

export async function decideBookingAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const session = await getSession();
  const { locale, dict } = await getDictionary();
  if (!session) return { ok: false, message: dict.errors.unauthorized };
  if (session.role !== "SECRETARY" && session.role !== "ADMIN") {
    return { ok: false, message: dict.errors.forbidden };
  }

  const parsed = decideSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    motif: formData.get("motif") || undefined,
  });
  if (!parsed.success) return { ok: false, message: dict.errors.validation };
  const { id, status, motif } = parsed.data;

  const booking = await getBookingWithRelations(id);
  if (!booking) return { ok: false, message: dict.errors.notFound };
  if (booking.status !== "PENDING") return { ok: false, message: dict.errors.generic };

  // A secretary may only decide bookings of rooms assigned to her
  if (session.role === "SECRETARY" && booking.room.secretaryId !== session.uid) {
    return { ok: false, message: dict.errors.forbidden };
  }

  if (status === "REJECTED" && !motif) {
    return { ok: false, message: dict.approvals.rejectReason };
  }

  if (status === "APPROVED") {
    // Re-check conflicts at decision time (someone may have been approved first)
    const conflict = await findConflict(
      booking.roomId,
      booking.date,
      booking.startTime,
      booking.endTime,
      booking.id
    );
    if (conflict) return { ok: false, message: dict.approvals.conflictOnApprove };
  }

  await prisma.booking.update({
    where: { id },
    data: {
      status,
      motif: status === "REJECTED" ? motif : null,
      decidedById: session.uid,
      decidedAt: new Date(),
    },
  });

  const involved = [
    booking.createdById,
    ...booking.participants.map((p) => p.user.id),
  ];
  const time = `${booking.date} · ${formatTime12(booking.startTime, locale)} – ${formatTime12(
    booking.endTime,
    locale
  )}`;
  await notifyUsers({
    userIds: involved,
    title: status === "APPROVED" ? dict.bookings.statusApproved : dict.bookings.statusRejected,
    body:
      status === "APPROVED"
        ? `${booking.title} — ${booking.room.name} · ${time}`
        : `${booking.title} — ${booking.room.name} · ${dict.bookings.rejectedReason}: ${motif}`,
    type: status === "APPROVED" ? "booking_approved" : "booking_rejected",
    link: "/bookings",
  });

  revalidatePath("/approvals");
  revalidatePath("/bookings");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  revalidatePath(`/rooms/${booking.roomId}`);

  return {
    ok: true,
    message: status === "APPROVED" ? dict.approvals.approved : dict.approvals.rejected,
  };
}

// ---------------------------------------------------------------------------
// Submit a room rating (participants + creator, after the lock window)
// ---------------------------------------------------------------------------
const ratingSchema = z.object({
  bookingId: z.string().min(1),
  stars: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(400).optional().or(z.literal("")),
});

export async function submitRatingAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const session = await getSession();
  const { dict } = await getDictionary();
  if (!session) return { ok: false, message: dict.errors.unauthorized };

  const parsed = ratingSchema.safeParse({
    bookingId: formData.get("bookingId"),
    stars: formData.get("stars"),
    comment: formData.get("comment") || undefined,
  });
  if (!parsed.success) return { ok: false, message: dict.errors.validation };
  const { bookingId, stars, comment } = parsed.data;

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { participants: true },
  });
  if (!booking) return { ok: false, message: dict.errors.notFound };
  if (booking.status !== "APPROVED") return { ok: false, message: dict.errors.generic };

  const isInvolved = booking.createdById === session.uid || booking.participants.some((p) => p.userId === session.uid);
  if (!isInvolved) return { ok: false, message: dict.errors.forbidden };

  const existing = await prisma.rating.findUnique({ where: { bookingId } });
  if (existing) return { ok: false, message: dict.ratings.alreadyRated };

  const settings = await getSettings();
  const { isRateable } = await import("@/lib/booking-service");
  if (!isRateable(booking, settings.ratingLockHours)) {
    return { ok: false, message: dict.ratings.tooEarly.replace("{hours}", String(settings.ratingLockHours)) };
  }

  await prisma.rating.create({
    data: {
      bookingId,
      roomId: booking.roomId,
      userId: session.uid,
      stars,
      comment: comment || null,
      status: "PENDING",
    },
  });

  revalidatePath("/ratings");
  revalidatePath("/bookings");
  return { ok: true, message: dict.ratings.submitted };
}

// ---------------------------------------------------------------------------
// Moderate a rating (ADMIN only)
// ---------------------------------------------------------------------------
export async function moderateRatingAction(
  id: string,
  status: "APPROVED" | "REJECTED",
  note?: string
): Promise<ActionResult> {
  const session = await getSession();
  const { dict } = await getDictionary();
  if (!session || session.role !== "ADMIN") return { ok: false, message: dict.errors.forbidden };

  const rating = await prisma.rating.findUnique({
    where: { id },
    include: { user: true, room: true },
  });
  if (!rating) return { ok: false, message: dict.errors.notFound };

  await prisma.rating.update({
    where: { id },
    data: { status, moderationNote: status === "REJECTED" ? note || null : null },
  });

  if (status === "REJECTED") {
    await notifyUsers({
      userIds: [rating.userId],
      title: dict.ratings.rejected,
      body: `${rating.room.name} — ${dict.ratings.rejectedNote}: ${note ?? ""}`.trim(),
      type: "rating_rejected",
      link: "/bookings",
    });
  }

  revalidatePath("/ratings");
  revalidatePath(`/rooms/${rating.roomId}`);
  return { ok: true, message: dict.settings.saved };
}

export async function deleteRatingAction(id: string): Promise<ActionResult> {
  const session = await getSession();
  const { dict } = await getDictionary();
  if (!session || session.role !== "ADMIN") return { ok: false, message: dict.errors.forbidden };
  const rating = await prisma.rating.delete({ where: { id } }).catch(() => null);
  if (!rating) return { ok: false, message: dict.errors.notFound };
  revalidatePath("/ratings");
  revalidatePath(`/rooms/${rating.roomId}`);
  return { ok: true, message: dict.ratings.rejected };
}

// --- Form-friendly wrappers (server pages) ---------------------------------

export async function approveRatingFormAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (id) await moderateRatingAction(id, "APPROVED");
}

export async function rejectRatingFormAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (id) await moderateRatingAction(id, "REJECTED");
}

export async function deleteRatingFormAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (id) await deleteRatingAction(id);
}
