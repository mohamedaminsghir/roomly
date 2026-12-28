import { describe, expect, it } from "vitest";
import { isOverlap, canCancel, isRateable } from "@/lib/booking-service";

describe("isOverlap — détection de conflits de créneaux", () => {
  it("deux créneaux disjoints ne se chevauchent pas", () => {
    expect(isOverlap(540, 600, 600, 660)).toBe(false); // 09:00-10:00 vs 10:00-11:00
  });
  it("un créneau englobé est un conflit", () => {
    expect(isOverlap(540, 660, 570, 630)).toBe(true);
  });
  it("un chevauchement partiel est un conflit", () => {
    expect(isOverlap(540, 600, 570, 660)).toBe(true);
  });
  it("le même créneau exact est un conflit", () => {
    expect(isOverlap(540, 600, 540, 600)).toBe(true);
  });
  it("zéro durée ne compte pas comme chevauchement", () => {
    expect(isOverlap(540, 540, 540, 600)).toBe(false);
  });
});

describe("canCancel — règles d'annulation", () => {
  const tomorrow = new Date(Date.now() + 86_400_000 * 2);
  const iso = tomorrow.toISOString().slice(0, 10);
  const booking = { date: iso, startTime: "10:00", createdById: "u1" };

  it("le créateur peut annuler avant l'échéance (24h)", () => {
    expect(canCancel(booking, "u1", "EMPLOYEE", 24)).toBe(true);
  });
  it("un autre employé ne peut pas annuler", () => {
    expect(canCancel(booking, "u2", "EMPLOYEE", 24)).toBe(false);
  });
  it("l'admin peut toujours annuler", () => {
    expect(canCancel(booking, "u2", "ADMIN", 24)).toBe(true);
  });
  it("trop tard = refus pour le créateur", () => {
    const soon = new Date(Date.now() + 3 * 3_600_000); // dans 3h
    const soonIso = soon.toISOString().slice(0, 10);
    const b = { date: soonIso, startTime: soon.toTimeString().slice(0, 5), createdById: "u1" };
    expect(canCancel(b, "u1", "EMPLOYEE", 24)).toBe(false);
  });
});

describe("isRateable — verrou d'évaluation", () => {
  it("verrouillé juste après la fin de la réunion", () => {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    expect(isRateable({ date: yesterday, endTime: "23:00" }, 24)).toBe(false);
  });
  it("déverrouillé bien après la fin", () => {
    const old = new Date(Date.now() - 86_400_000 * 5).toISOString().slice(0, 10);
    expect(isRateable({ date: old, endTime: "09:00" }, 24)).toBe(true);
  });
});
