"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n";
import { generatePassword, generateUsername, hashPassword } from "@/lib/auth/password";
import { notifyUsers } from "@/lib/notification-service";
import type { ActionResult } from "@/actions/bookings";
import { ROLES } from "@/lib/constants";

async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return null;
  return session;
}

const userSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(ROLES),
  department: z.string().trim().max(80).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export type CreateUserResult = {
  ok: boolean;
  message: string;
  password?: string;
  username?: string;
};

/** Create a user with an auto-generated neutral username + strong password (shown once). */
export async function createUserAction(
  _prev: CreateUserResult | null,
  formData: FormData
): Promise<CreateUserResult> {
  const { dict } = await getDictionary();
  const admin = await requireAdmin();
  if (!admin) return { ok: false, message: dict.errors.forbidden };

  const parsed = userSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    role: formData.get("role"),
    department: formData.get("department") || undefined,
    phone: formData.get("phone") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return { ok: false, message: dict.errors.validation };
  const data = parsed.data;

  const emailTaken = await prisma.user.findUnique({ where: { email: data.email } });
  if (emailTaken) return { ok: false, message: dict.users.emailTaken };

  // Unique username retry loop
  let username = generateUsername();
  for (let i = 0; i < 5; i++) {
    const taken = await prisma.user.findUnique({ where: { username } });
    if (!taken) break;
    username = generateUsername();
  }

  const password = generatePassword();

  const user = await prisma.user.create({
    data: {
      username,
      fullName: data.fullName,
      email: data.email,
      role: data.role,
      department: data.department || null,
      phone: data.phone || null,
      notes: data.notes || null,
      passwordHash: await hashPassword(password),
    },
  });

  await notifyUsers({
    userIds: [user.id],
    title: dict.dashboard.welcomeTitle,
    body: `${dict.login.email}: ${user.email} · ${dict.users.username}: ${username}`,
    type: "account",
    link: "/profile",
  });

  revalidatePath("/users");
  revalidatePath("/dashboard");
  return { ok: true, message: dict.users.created, password, username };
}

export async function updateUserAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const { dict } = await getDictionary();
  if (!(await requireAdmin())) return { ok: false, message: dict.errors.forbidden };

  const id = String(formData.get("id") ?? "");
  const parsed = userSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    role: formData.get("role"),
    department: formData.get("department") || undefined,
    phone: formData.get("phone") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success || !id) return { ok: false, message: dict.errors.validation };
  const data = parsed.data;

  const emailTaken = await prisma.user.findFirst({
    where: { email: data.email, id: { not: id } },
  });
  if (emailTaken) return { ok: false, message: dict.users.emailTaken };

  await prisma.user.update({ where: { id }, data: { ...data } });
  revalidatePath("/users");
  return { ok: true, message: dict.users.updated };
}

/** Reset a user's password — returns the new password once. */
export async function resetUserPasswordAction(id: string): Promise<ActionResult & { password?: string }> {
  const { dict } = await getDictionary();
  const admin = await requireAdmin();
  if (!admin) return { ok: false, message: dict.errors.forbidden };

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return { ok: false, message: dict.errors.notFound };
  if (user.id === admin.uid) return { ok: false, message: dict.errors.forbidden };

  const password = generatePassword();
  await prisma.user.update({
    where: { id },
    data: { passwordHash: await hashPassword(password) },
  });

  await notifyUsers({
    userIds: [user.id],
    title: dict.users.resetPassword,
    body: dict.profile.passwordPolicy,
    type: "account",
    link: "/profile",
  });

  revalidatePath("/users");
  return { ok: true, message: dict.users.updated, password };
}

export async function toggleUserActivationAction(id: string): Promise<ActionResult> {
  const { dict } = await getDictionary();
  const admin = await requireAdmin();
  if (!admin) return { ok: false, message: dict.errors.forbidden };

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return { ok: false, message: dict.errors.notFound };
  if (user.id === admin.uid) return { ok: false, message: dict.errors.forbidden };

  await prisma.user.update({ where: { id }, data: { isActive: !user.isActive } });
  revalidatePath("/users");
  return { ok: true, message: dict.users.updated };
}

export async function deleteUserAction(id: string): Promise<ActionResult> {
  const { dict } = await getDictionary();
  const admin = await requireAdmin();
  if (!admin) return { ok: false, message: dict.errors.forbidden };

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return { ok: false, message: dict.errors.notFound };
  if (user.id === admin.uid) return { ok: false, message: dict.errors.forbidden };
  if (user.role === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: "ADMIN", isActive: true } });
    if (admins <= 1) return { ok: false, message: dict.errors.forbidden };
  }

  await prisma.user.delete({ where: { id } });
  revalidatePath("/users");
  revalidatePath("/dashboard");
  return { ok: true, message: dict.users.deleted };
}
