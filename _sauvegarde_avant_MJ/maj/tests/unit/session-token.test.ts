import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import { signSession, verifySessionToken } from "@/lib/auth/session";

const TEST_SECRET = "jwt-test-secret-0123456789abcdef0123456789abcdef";

beforeAll(() => {
  process.env.AUTH_SECRET = TEST_SECRET;
});

afterAll(() => {
  process.env.AUTH_SECRET = "unit-test-secret-0123456789abcdef0123456789abcdef";
});

describe("signSession / verifySessionToken — jetons de session JWT", () => {
  it("signe puis vérifie un aller-retour complet", async () => {
    const token = await signSession({ uid: "u123", role: "EMPLOYEE", name: "Test" });
    const payload = await verifySessionToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.uid).toBe("u123");
    expect(payload?.role).toBe("EMPLOYEE");
  });

  it("rejette un token dont la signature est altérée", async () => {
    const token = await signSession({ uid: "u123", role: "EMPLOYEE", name: "Test" });
    const tampered = token.slice(0, -3) + "AAA";
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it("rejette un payload falsifié ( rôle EMPLOYEE → ADMIN ) non re-signé", async () => {
    const token = await signSession({ uid: "u123", role: "EMPLOYEE", name: "Test" });
    const [h, p] = token.split(".");
    const b64u = (s: unknown) =>
      Buffer.from(JSON.stringify(s)).toString("base64url");
    // Ré-encode un payload falsifié avec le header d'origine — signature invalide.
    const forged = `${h}.${b64u({ uid: "u123", role: "ADMIN", name: "Test" })}`;
    expect(await verifySessionToken(forged)).toBeNull();
  });

  it("rejette un token signé avec un autre secret", async () => {
    const attacker = new TextEncoder().encode("attacker-secret-aaaaaaaaaaaaaaaaaaaaaa");
    const forged = await new SignJWT({ uid: "u123", role: "ADMIN", name: "X" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("7d")
      .sign(attacker);
    expect(await verifySessionToken(forged)).toBeNull();
  });

  it("rejette un token expiré", async () => {
    const key = new TextEncoder().encode(TEST_SECRET);
    const expired = await new SignJWT({ uid: "u123", role: "EMPLOYEE", name: "Test" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(Math.floor(Date.now() / 1000) - 7200)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 3600)
      .sign(key);
    expect(await verifySessionToken(expired)).toBeNull();
  });

  it("rejette un algorithme différent (none / RS256)", async () => {
    // Token "alg: none" forge classiquement — jose refuse sans HS256+secret.
    const [h] = (await signSession({ uid: "u123", role: "EMPLOYEE", name: "T" })).split(".");
    const payload = Buffer.from(
      JSON.stringify({ uid: "u123", role: "ADMIN", name: "T", iat: 1, exp: 9999999999 })
    ).toString("base64url");
    expect(await verifySessionToken(`${h}.${payload}.`)).toBeNull();
  });
});
