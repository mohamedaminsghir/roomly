import { describe, expect, it } from "vitest";
import {
  checkPasswordPolicy,
  generatePassword,
  generateUsername,
  hashPassword,
  verifyPassword,
} from "@/lib/auth/password";

describe("checkPasswordPolicy — politique des mots de passe", () => {
  it("8+ caractères avec lettres et chiffres = valide", () => {
    expect(checkPasswordPolicy("Roomly26").valid).toBe(true);
  });
  it("7 caractères = trop court", () => {
    expect(checkPasswordPolicy("Ab1defg").valid).toBe(false);
  });
  it("sans chiffre = refusé", () => {
    expect(checkPasswordPolicy("azertyuiop").valid).toBe(false);
  });
  it("sans lettre = refusé", () => {
    expect(checkPasswordPolicy("12345678").valid).toBe(false);
  });
});

describe("hashPassword / verifyPassword — bcrypt", () => {
  it("vérifie un mot de passe correct et rejette un faux", async () => {
    const hash = await hashPassword("Secret@26");
    expect(await verifyPassword("Secret@26", hash)).toBe(true);
    expect(await verifyPassword("Secret@27", hash)).toBe(false);
  });
  it("le hash ne contient jamais le mot de passe en clair", async () => {
    const hash = await hashPassword("Clair@26");
    expect(hash.includes("Clair")).toBe(false);
    expect(hash.startsWith("$2")).toBe(true);
  });
});

describe("generatePassword / generateUsername — génération aléatoire", () => {
  const SAFE_ALPHABET =
    "ABCDEFGHJKLMNPQRSTUVWXYZ" + "abcdefghijkmnopqrstuvwxyz" + "23456789" + "@#%*+?!";

  it("longueur demandée et uniquement des caractères sûrs", () => {
    for (let i = 0; i < 25; i++) {
      const p = generatePassword(14);
      expect(p.length).toBe(14);
      for (const ch of p) {
        expect(SAFE_ALPHABET.includes(ch)).toBe(true);
      }
    }
  });
  it("deux générations successives diffèrent (aléatoire)", () => {
    const set = new Set(Array.from({ length: 40 }, () => generatePassword(14)));
    expect(set.size).toBeGreaterThan(35);
  });
  it("identifiant neutre au format rly.xx1234", () => {
    expect(generateUsername()).toMatch(/^rly\.[a-z]{2}[0-9]{4}$/);
  });
});
