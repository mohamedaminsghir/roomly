"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifyPassword, hashPassword, checkPasswordPolicy } from "@/lib/auth/password";
import { createSession, destroySession, getSession } from "@/lib/auth/session";
import { isLoginLocked, registerFailedLogin, resetLoginAttempts } from "@/lib/auth/rate-limit";
import { LOCALE_COOKIE, THEME_COOKIE } from "@/lib/constants";
import { getLocale } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n/dictionaries/fr";

export type LoginState = { ok: boolean; message: string } | null;

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const { locale, dict } = await getDictionarySafe();

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { ok: false, message: dict.errors.validation };

  const { email, password } = parsed.data;

  if (isLoginLocked(email)) return { ok: false, message: dict.login.locked };

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    registerFailedLogin(email);
    return { ok: false, message: dict.login.invalid };
  }
  if (!user.isActive) return { ok: false, message: dict.login.inactive };

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    registerFailedLogin(email);
    return { ok: false, message: dict.login.invalid };
  }

  resetLoginAttempts(email);

  await createSession({ uid: user.id, role: user.role as "ADMIN" | "SECRETARY" | "EMPLOYEE", name: user.fullName });

  const next = formData.get("next");
  redirect(typeof next === "string" && next.startsWith("/") ? next : "/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

export async function changeMyPasswordAction(
  _prev: { ok: boolean; message: string } | null,
  formData: FormData
): Promise<{ ok: boolean; message: string } | null> {
  const session = await getSession();
  const { dict } = await getDictionarySafe();
  if (!session) return { ok: false, message: dict.errors.unauthorized };

  const current = String(formData.get("currentPassword") ?? "");
  const next1 = String(formData.get("newPassword") ?? "");
  const next2 = String(formData.get("confirmPassword") ?? "");

  if (next1 !== next2) return { ok: false, message: dict.profile.passwordMismatch };

  const policy = checkPasswordPolicy(next1);
  if (!policy.valid) {
    return {
      ok: false,
      message: policy.reason === "tooShort" ? dict.profile.passwordTooShort : dict.profile.passwordWeak,
    };
  }

  const user = await prisma.user.findUnique({ where: { id: session.uid } });
  if (!user) return { ok: false, message: dict.errors.notFound };
  if (!(await verifyPassword(current, user.passwordHash))) {
    return { ok: false, message: dict.profile.wrongPassword };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(next1) },
  });

  return { ok: true, message: dict.profile.passwordChanged };
}

/** UI preference actions (locale / theme) — safe for any visitor. */
export async function setLocaleAction(locale: string): Promise<void> {
  if (locale !== "fr" && locale !== "ar") return;
  const jar = await cookies();
  jar.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}

export async function setThemeAction(theme: string): Promise<void> {
  if (theme !== "dark" && theme !== "light") return;
  const jar = await cookies();
  jar.set(THEME_COOKIE, theme, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}

async function getDictionarySafe(): Promise<{ locale: "fr" | "ar"; dict: Dictionary }> {
  const locale = await getLocale();
  const mod =
    locale === "ar"
      ? await import("@/lib/i18n/dictionaries/ar")
      : await import("@/lib/i18n/dictionaries/fr");
  return { locale, dict: mod.default as Dictionary };
}
