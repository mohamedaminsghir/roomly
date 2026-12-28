/**
 * Role and status constants shared across the app.
 * Kept in one place so the vocabulary never drifts between layers.
 */

export const ROLES = ["ADMIN", "SECRETARY", "EMPLOYEE"] as const;
export type Role = (typeof ROLES)[number];

export const BOOKING_STATUSES = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const RATING_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type RatingStatus = (typeof RATING_STATUSES)[number];

export const NOTIFICATION_TYPES = {
  bookingApproved: "booking_approved",
  bookingRejected: "booking_rejected",
  bookingCancelled: "booking_cancelled",
  account: "account",
  ratingRejected: "rating_rejected",
  info: "info",
} as const;

export const SESSION_COOKIE = "roomly_session";
export const LOCALE_COOKIE = "roomly_locale";
export const THEME_COOKIE = "roomly_theme";

/** Application version — single source of truth (package.json + footer). */
export const APP_VERSION = "2.1.0";

export const DEFAULT_ORG_NAME = "Roomly";

/** Working hours used to build the time <select> options (30-minute steps). */
export const DAY_START_MINUTES = 8 * 60; // 08:00
export const DAY_END_MINUTES = 20 * 60; // 20:00
export const TIME_STEP_MINUTES = 30;

export function timeOptions(): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  for (let m = DAY_START_MINUTES; m <= DAY_END_MINUTES; m += TIME_STEP_MINUTES) {
    const value = minutesToHHMM(m);
    out.push({ value, label: value });
  }
  return out;
}

export function minutesToHHMM(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  return h * 60 + m;
}

/** Maximum selectable star rating for a room. */
export const MAX_STARS = 5;
