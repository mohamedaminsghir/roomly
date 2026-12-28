import { describe, expect, it } from "vitest";
import {
  loginAccountLimiter,
  loginIpLimiter,
  allowBookingCreation,
} from "@/lib/auth/rate-limit";

const uid = () => `u-${Math.random().toString(36).slice(2, 10)}`;

describe("loginAccountLimiter — 5 échecs → verrou", () => {
  it("verrouille après 5 échecs consécutifs", () => {
    const email = `${uid()}@test.local`;
    for (let i = 0; i < 5; i++) loginAccountLimiter.registerFailure(email);
    expect(loginAccountLimiter.isLocked(email)).toBe(true);
  });

  it("4 échecs ne verrouillent pas encore", () => {
    const email = `${uid()}@test.local`;
    for (let i = 0; i < 4; i++) loginAccountLimiter.registerFailure(email);
    expect(loginAccountLimiter.isLocked(email)).toBe(false);
  });

  it("reset débloque immédiatement (connexion réussie)", () => {
    const email = `${uid()}@test.local`;
    for (let i = 0; i < 5; i++) loginAccountLimiter.registerFailure(email);
    loginAccountLimiter.reset(email);
    expect(loginAccountLimiter.isLocked(email)).toBe(false);
  });

  it("les échecs d'un compte n'affectent pas un autre compte (clés isolées)", () => {
    const a = `${uid()}@test.local`;
    const b = `${uid()}@test.local`;
    for (let i = 0; i < 5; i++) loginAccountLimiter.registerFailure(a);
    expect(loginAccountLimiter.isLocked(b)).toBe(false);
  });
});

describe("loginIpLimiter — anti password-spray (30 échecs / origine)", () => {
  it("verrouille l'origine après 30 échecs", () => {
    const ip = uid();
    for (let i = 0; i < 30; i++) loginIpLimiter.registerFailure(ip);
    expect(loginIpLimiter.isLocked(ip)).toBe(true);
  });

  it("une autre origine reste libre", () => {
    const ip = uid();
    for (let i = 0; i < 30; i++) loginIpLimiter.registerFailure(ip);
    expect(loginIpLimiter.isLocked(uid())).toBe(false);
  });
});

describe("allowBookingCreation — anti-flood (10 / heure / utilisateur)", () => {
  it("laisse passer 10 soumissions puis bloque la 11e", () => {
    const user = uid();
    for (let i = 0; i < 10; i++) expect(allowBookingCreation(user)).toBe(true);
    expect(allowBookingCreation(user)).toBe(false);
    expect(allowBookingCreation(user)).toBe(false);
  });

  it("un utilisateur ne bloque pas un autre", () => {
    const a = uid();
    const b = uid();
    for (let i = 0; i < 15; i++) allowBookingCreation(a);
    expect(allowBookingCreation(b)).toBe(true);
  });
});
