"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n";
import type { ActionResult } from "@/actions/bookings";

async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return null;
  return session;
}

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------
const roomSchema = z.object({
  name: z.string().trim().min(2).max(80),
  siteId: z.string().min(1),
  capacity: z.coerce.number().int().min(1).max(500),
  floor: z.string().trim().max(60).optional().or(z.literal("")),
  equipment: z.string().trim().max(300).optional().or(z.literal("")),
  secretaryId: z.string().optional().or(z.literal("")),
});

export async function createRoomAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const { dict } = await getDictionary();
  if (!(await requireAdmin())) return { ok: false, message: dict.errors.forbidden };

  const parsed = roomSchema.safeParse({
    name: formData.get("name"),
    siteId: formData.get("siteId"),
    capacity: formData.get("capacity") ?? 10,
    floor: formData.get("floor") || undefined,
    equipment: formData.get("equipment") || undefined,
    secretaryId: formData.get("secretaryId") || undefined,
  });
  if (!parsed.success) return { ok: false, message: dict.errors.validation };

  const exists = await prisma.room.findFirst({
    where: { siteId: parsed.data.siteId, name: parsed.data.name },
  });
  if (exists) return { ok: false, message: dict.errors.generic };

  await prisma.room.create({
    data: {
      name: parsed.data.name,
      siteId: parsed.data.siteId,
      capacity: parsed.data.capacity,
      floor: parsed.data.floor || null,
      equipment: parsed.data.equipment || null,
      secretaryId: parsed.data.secretaryId || null,
    },
  });

  revalidatePath("/rooms");
  revalidatePath("/dashboard");
  return { ok: true, message: dict.rooms.created };
}

export async function updateRoomAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const { dict } = await getDictionary();
  if (!(await requireAdmin())) return { ok: false, message: dict.errors.forbidden };

  const id = String(formData.get("id") ?? "");
  const parsed = roomSchema.safeParse({
    name: formData.get("name"),
    siteId: formData.get("siteId"),
    capacity: formData.get("capacity") ?? 10,
    floor: formData.get("floor") || undefined,
    equipment: formData.get("equipment") || undefined,
    secretaryId: formData.get("secretaryId") || undefined,
  });
  if (!parsed.success || !id) return { ok: false, message: dict.errors.validation };

  await prisma.room.update({
    where: { id },
    data: {
      name: parsed.data.name,
      siteId: parsed.data.siteId,
      capacity: parsed.data.capacity,
      floor: parsed.data.floor || null,
      equipment: parsed.data.equipment || null,
      secretaryId: parsed.data.secretaryId || null,
    },
  });

  revalidatePath("/rooms");
  revalidatePath(`/rooms/${id}`);
  return { ok: true, message: dict.rooms.updated };
}

export async function toggleRoomAction(id: string): Promise<ActionResult> {
  const { dict } = await getDictionary();
  if (!(await requireAdmin())) return { ok: false, message: dict.errors.forbidden };
  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) return { ok: false, message: dict.errors.notFound };
  await prisma.room.update({ where: { id }, data: { isActive: !room.isActive } });
  revalidatePath("/rooms");
  return { ok: true, message: room.isActive ? dict.rooms.deactivate : dict.rooms.activate };
}

export async function deleteRoomAction(id: string): Promise<ActionResult> {
  const { dict } = await getDictionary();
  if (!(await requireAdmin())) return { ok: false, message: dict.errors.forbidden };
  const count = await prisma.booking.count({ where: { roomId: id } });
  if (count > 0) return { ok: false, message: dict.rooms.deleteBlocked };
  await prisma.room.delete({ where: { id } }).catch(() => null);
  revalidatePath("/rooms");
  revalidatePath("/dashboard");
  return { ok: true, message: dict.rooms.deleted };
}

// ---------------------------------------------------------------------------
// Sites
// ---------------------------------------------------------------------------
const siteSchema = z.object({
  name: z.string().trim().min(2).max(80),
  address: z.string().trim().max(160).optional().or(z.literal("")),
});

export async function createSiteAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const { dict } = await getDictionary();
  if (!(await requireAdmin())) return { ok: false, message: dict.errors.forbidden };
  const parsed = siteSchema.safeParse({
    name: formData.get("name"),
    address: formData.get("address") || undefined,
  });
  if (!parsed.success) return { ok: false, message: dict.errors.validation };
  const exists = await prisma.site.findUnique({ where: { name: parsed.data.name } });
  if (exists) return { ok: false, message: dict.errors.generic };
  await prisma.site.create({ data: { name: parsed.data.name, address: parsed.data.address || null } });
  revalidatePath("/sites");
  revalidatePath("/rooms");
  return { ok: true, message: dict.sites.created };
}

export async function updateSiteAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const { dict } = await getDictionary();
  if (!(await requireAdmin())) return { ok: false, message: dict.errors.forbidden };
  const id = String(formData.get("id") ?? "");
  const parsed = siteSchema.safeParse({
    name: formData.get("name"),
    address: formData.get("address") || undefined,
  });
  if (!parsed.success || !id) return { ok: false, message: dict.errors.validation };
  await prisma.site.update({
    where: { id },
    data: { name: parsed.data.name, address: parsed.data.address || null },
  });
  revalidatePath("/sites");
  return { ok: true, message: dict.sites.updated };
}

export async function deleteSiteAction(id: string): Promise<ActionResult> {
  const { dict } = await getDictionary();
  if (!(await requireAdmin())) return { ok: false, message: dict.errors.forbidden };
  const rooms = await prisma.room.count({ where: { siteId: id } });
  if (rooms > 0) return { ok: false, message: dict.sites.deleteBlocked };
  await prisma.site.delete({ where: { id } }).catch(() => null);
  revalidatePath("/sites");
  return { ok: true, message: dict.sites.deleted };
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
const settingsSchema = z.object({
  organizationName: z.string().trim().min(2).max(60),
  cancellationDeadlineHours: z.coerce.number().int().min(1).max(168),
  ratingLockHours: z.coerce.number().int().min(0).max(168),
  maxAdvanceDays: z.coerce.number().int().min(1).max(365),
  minBookingMinutes: z.coerce.number().int().min(15).max(480),
});

export async function updateSettingsAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const { dict } = await getDictionary();
  if (!(await requireAdmin())) return { ok: false, message: dict.errors.forbidden };
  const parsed = settingsSchema.safeParse({
    organizationName: formData.get("organizationName"),
    cancellationDeadlineHours: formData.get("cancellationDeadlineHours"),
    ratingLockHours: formData.get("ratingLockHours"),
    maxAdvanceDays: formData.get("maxAdvanceDays"),
    minBookingMinutes: formData.get("minBookingMinutes"),
  });
  if (!parsed.success) return { ok: false, message: dict.errors.validation };

  await prisma.settings.update({
    where: { id: "singleton" },
    data: parsed.data,
  });

  revalidatePath("/", "layout");
  revalidatePath("/settings");
  return { ok: true, message: dict.settings.saved };
}

/** Plain-form wrapper for the settings page. */
export async function updateSettingsFormAction(formData: FormData): Promise<void> {
  await updateSettingsAction(null, formData);
}
