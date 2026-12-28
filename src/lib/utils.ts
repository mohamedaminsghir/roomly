import type { BookingStatus, Role } from "@/lib/constants";

type ClassRecord = Record<string, boolean | undefined | null>;

/** Minimal className joiner (clsx-style, zero dependencies). Accepts strings,
 * booleans (false is ignored), and { class: condition } records. */
export function cn(
  ...parts: (string | boolean | null | undefined | ClassRecord)[]
): string {
  const out: string[] = [];
  for (const part of parts) {
    if (!part || part === true) continue;
    if (typeof part === "string") out.push(part);
    else {
      for (const [key, on] of Object.entries(part)) {
        if (on) out.push(key);
      }
    }
  }
  return out.join(" ");
}

/** Deterministic pastel color per user for avatar initials. */
const AVATAR_COLORS = [
  "bg-teal-100 text-teal-700 dark:bg-teal-900/60 dark:text-teal-200",
  "bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-200",
  "bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-200",
  "bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-200",
  "bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-200",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200",
];

export function avatarColor(seed: string): string {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

/** Status → badge classes (single source of truth for styling). */
export const STATUS_STYLES: Record<BookingStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/30",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30",
  REJECTED: "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/30",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-400/30",
};

/** Status → soft background for calendar chips. */
export const STATUS_CHIP_STYLES: Record<BookingStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200",
  APPROVED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
  REJECTED: "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200",
  CANCELLED: "bg-slate-100 text-slate-600 dark:bg-slate-500/20 dark:text-slate-300",
};

export const ROLE_STYLES: Record<Role, string> = {
  ADMIN: "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-400/30",
  SECRETARY: "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-400/30",
  EMPLOYEE: "bg-slate-50 text-slate-600 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-400/30",
};

// ---------------------------------------------------------------------------
// Date helpers (locale aware, timezone-safe: bookings are plain calendar data)
// ---------------------------------------------------------------------------

export function todayISO(): string {
  const now = new Date();
  return toISODate(now);
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map((n) => parseInt(n, 10));
  return new Date(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0);
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Booking end as a real Date (date + endTime). */
export function bookingEndAsDate(dateISO: string, endTime: string): Date {
  const [y, mo, d] = dateISO.split("-").map((n) => parseInt(n, 10));
  const [h, mi] = endTime.split(":").map((n) => parseInt(n, 10));
  return new Date(y, mo - 1, d, h, mi, 0, 0);
}

export function bookingStartAsDate(dateISO: string, startTime: string): Date {
  const [y, mo, d] = dateISO.split("-").map((n) => parseInt(n, 10));
  const [h, mi] = startTime.split(":").map((n) => parseInt(n, 10));
  return new Date(y, mo - 1, d, h, mi, 0, 0);
}

export function formatDate(iso: string, locale: string): string {
  return parseISODate(iso).toLocaleDateString(locale === "ar" ? "ar-MA" : "fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateShort(iso: string, locale: string): string {
  return parseISODate(iso).toLocaleDateString(locale === "ar" ? "ar-MA" : "fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: Date, locale: string): string {
  return date.toLocaleString(locale === "ar" ? "ar-MA" : "fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime12(hhmm: string, locale: string): string {
  const [h, m] = hhmm.split(":");
  const d = new Date(2000, 0, 1, parseInt(h, 10), parseInt(m, 10));
  return d.toLocaleTimeString(locale === "ar" ? "ar-MA" : "fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function relativeTime(date: Date, locale: string): string {
  const diffMs = Date.now() - date.getTime();
  const rtf = new Intl.RelativeTimeFormat(locale === "ar" ? "ar-MA" : "fr-FR", { numeric: "auto" });
  const minutes = Math.round(diffMs / 60000);
  if (Math.abs(minutes) < 60) return rtf.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return rtf.format(-hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 7) return rtf.format(-days, "day");
  const weeks = Math.round(days / 7);
  if (Math.abs(weeks) < 5) return rtf.format(-weeks, "week");
  const months = Math.round(days / 30);
  return rtf.format(-months, "month");
}

/** Month matrix (6 weeks × 7 days) for the calendar view, starting on Monday. */
export function monthMatrix(year: number, month0: number): string[][] {
  const first = new Date(year, month0, 1);
  const offset = (first.getDay() + 6) % 7; // Monday-first
  const weeks: string[][] = [];
  let cursor = new Date(year, month0, 1 - offset, 12);
  for (let w = 0; w < 6; w++) {
    const week: string[] = [];
    for (let d = 0; d < 7; d++) {
      week.push(toISODate(cursor));
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1, 12);
    }
    weeks.push(week);
  }
  return weeks;
}

export function weekdayLabels(locale: string): string[] {
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : "fr-FR", { weekday: "short" });
  // Monday-first order
  const base = new Date(2024, 0, 1); // Monday
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    return fmt.format(d).replace(".", "");
  });
}

export function monthTitle(year: number, month0: number, locale: string): string {
  const d = new Date(year, month0, 1);
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : "fr-FR", {
    month: "long",
    year: "numeric",
  });
  return fmt.format(d);
}

export function greetingKey(): "greetingMorning" | "greetingAfternoon" | "greetingEvening" {
  const h = new Date().getHours();
  if (h < 12) return "greetingMorning";
  if (h < 18) return "greetingAfternoon";
  return "greetingEvening";
}

/** Duration in minutes → localized human string. */
export function durationLabel(minutes: number, locale: string): string {
  const dict = locale === "ar" ? { h: "س", m: "د" } : { h: "h", m: "min" };
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && !m) return `${h} ${dict.h}`;
  if (!h) return `${m} ${dict.m}`;
  return `${h} ${dict.h} ${m} ${dict.m}`;
}

// ---------------------------------------------------------------------------
// Day-timeline helpers (calendar day view)
// ---------------------------------------------------------------------------

/** Greedy lane assignment so overlapping bookings stack inside one room row.
 * Pure function — covered by unit tests (tests/unit/timeline-lanes.test.ts). */
export type LaneInput = { startTime: string; endTime: string };

export function assignLanes<T extends LaneInput>(items: T[]): {
  items: (T & { lane: number })[];
  lanes: number;
} {
  const sorted = [...items].sort((a, b) =>
    a.startTime === b.startTime
      ? a.endTime.localeCompare(b.endTime)
      : a.startTime.localeCompare(b.startTime)
  );
  const laneEnds: string[] = [];
  const out = sorted.map((item) => {
    let lane = laneEnds.findIndex((end) => end <= item.startTime);
    if (lane === -1) {
      laneEnds.push(item.endTime);
      lane = laneEnds.length - 1;
    } else {
      laneEnds[lane] = item.endTime;
    }
    return { ...item, lane };
  });
  return { items: out, lanes: Math.max(1, laneEnds.length) };
}
