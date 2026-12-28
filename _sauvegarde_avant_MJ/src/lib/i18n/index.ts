import "server-only";
import { cookies } from "next/headers";
import { defaultLocale, isLocale, type Locale } from "./config";
import { LOCALE_COOKIE } from "@/lib/constants";
import fr from "./dictionaries/fr";
import ar from "./dictionaries/ar";
import type { Dictionary } from "./dictionaries/fr";

const dictionaries: Record<Locale, Dictionary> = { fr, ar };

/** Read the user's locale from the cookie (falls back to French). */
export async function getLocale(): Promise<Locale> {
  const jar = await cookies();
  const value = jar.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : defaultLocale;
}

/** Dictionary for the current request's locale. */
export async function getDictionary(): Promise<{ locale: Locale; dict: Dictionary }> {
  const locale = await getLocale();
  return { locale, dict: dictionaries[locale] };
}

/** Tiny template helper: t("Bonsoir {name}", { name: "Ali" }) style. */
export function t(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (m, key) =>
    key in vars ? String(vars[key]) : m
  );
}
