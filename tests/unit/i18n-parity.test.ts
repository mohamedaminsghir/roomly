import { describe, expect, it } from "vitest";
import fr from "@/lib/i18n/dictionaries/fr";
import ar from "@/lib/i18n/dictionaries/ar";

/** Recursively collect the key paths of a dictionary-shaped object. */
function keyPaths(obj: unknown, prefix = ""): string[] {
  if (Array.isArray(obj)) return [prefix];
  if (obj && typeof obj === "object") {
    return Object.entries(obj).flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k));
  }
  return [prefix];
}

/** Recursively collect string values (translation strings). */
function stringValues(obj: unknown): string[] {
  if (typeof obj === "string") return [obj];
  if (Array.isArray(obj)) return obj.flatMap(stringValues);
  if (obj && typeof obj === "object") return Object.values(obj).flatMap(stringValues);
  return [];
}

describe("i18n — parité FR / AR", () => {
  it("l'arabe définit exactement les mêmes clés que le français", () => {
    const frKeys = keyPaths(fr).sort();
    const arKeys = keyPaths(ar).sort();
    expect(arKeys).toEqual(frKeys);
  });

  it("aucune traduction vide côté arabe", () => {
    const empties = stringValues(ar).filter((s) => s.trim().length === 0);
    expect(empties).toEqual([]);
  });

  it("les placeholders {…} sont identiques dans les deux langues", () => {
    const ph = (s: string) => (s.match(/\{[^}]+\}/g) ?? []).sort().join(",");
    const pairs: [string, string][] = [
      [fr.calendar.dayDetails, ar.calendar.dayDetails],
      [fr.bookings.cancelTooLate, ar.bookings.cancelTooLate],
      [fr.approvals.withParticipants, ar.approvals.withParticipants],
      [fr.ratings.tooEarly, ar.ratings.tooEarly],
      [fr.errors.durationTooShort, ar.errors.durationTooShort],
      [fr.rooms.ratingsCount, ar.rooms.ratingsCount],
    ];
    for (const [f, a] of pairs) expect(ph(a)).toBe(ph(f));
  });

  it("le dictionnaire FR/AR déclare 8 entrées FAQ chacune", () => {
    expect(fr.faq.items.length).toBe(8);
    expect(ar.faq.items.length).toBe(8);
  });
});
