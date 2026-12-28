import { describe, expect, it } from "vitest";
import { createSchema, loginSchema } from "@/lib/schemas";
import { loginAccountLimiter } from "@/lib/auth/rate-limit";

const validBooking = {
  title: "Comité de pilotage",
  roomId: "room-1",
  date: "2026-06-15",
  startTime: "10:00",
  endTime: "11:00",
  purpose: "",
  participants: [],
};

describe("createSchema — validation d'une réservation", () => {
  it("accepte une réservation valide", () => {
    expect(createSchema.safeParse(validBooking).success).toBe(true);
  });
  it("rejette un titre trop court", () => {
    expect(createSchema.safeParse({ ...validBooking, title: "ab" }).success).toBe(false);
  });
  it("rejette un titre trop long (>120)", () => {
    expect(createSchema.safeParse({ ...validBooking, title: "x".repeat(121) }).success).toBe(false);
  });
  it("rejette une date hors format ISO", () => {
    expect(createSchema.safeParse({ ...validBooking, date: "15/06/2026" }).success).toBe(false);
  });
  it("rejette une heure invalide (24:30 / 9h5)", () => {
    expect(createSchema.safeParse({ ...validBooking, startTime: "24:30" }).success).toBe(false);
    expect(createSchema.safeParse({ ...validBooking, endTime: "9:05" }).success).toBe(false);
  });
  it("borne le nombre de participants (max 50 — garde-fou mémoire)", () => {
    const many = Array.from({ length: 51 }, (_, i) => `u${i}`);
    expect(createSchema.safeParse({ ...validBooking, participants: many }).success).toBe(false);
    const fifty = many.slice(0, 50);
    expect(createSchema.safeParse({ ...validBooking, participants: fifty }).success).toBe(true);
  });
  it("rejette un ID de salle vide", () => {
    expect(createSchema.safeParse({ ...validBooking, roomId: "" }).success).toBe(false);
  });
});

describe("loginSchema — validation des identifiants", () => {
  it("accepte un email valide et normalise la casse", () => {
    const r = loginSchema.safeParse({ email: "  Admin@Roomly.LOCAL  ", password: "x" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("admin@roomly.local");
  });
  it("rejette un email malformé", () => {
    expect(loginSchema.safeParse({ email: "pas-un-email", password: "x" }).success).toBe(false);
  });
  it("rejette un mot de passe vide", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("loginAccountLimiter — verrouillage après échecs répétés", () => {
  it("verrouille le compte après 5 échecs puis se réinitialise", () => {
    const email = `victim-${Math.random().toString(36).slice(2)}@test.local`;
    for (let i = 0; i < 5; i++) {
      expect(loginAccountLimiter.isLocked(email)).toBe(false);
      loginAccountLimiter.registerFailure(email);
    }
    expect(loginAccountLimiter.isLocked(email)).toBe(true);
    loginAccountLimiter.reset(email);
    expect(loginAccountLimiter.isLocked(email)).toBe(false);
  });
});
