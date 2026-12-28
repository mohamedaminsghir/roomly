import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/auth/redirect";

describe("safeNextPath — durcissement anti open-redirect", () => {
  it("accepte un chemin interne simple", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
  });
  it("accepte un chemin interne avec query", () => {
    expect(safeNextPath("/bookings?room=1")).toBe("/bookings?room=1");
  });
  it("rejette une URL absolue externe", () => {
    expect(safeNextPath("https://evil.example.com")).toBeNull();
  });
  it("rejette l'URL protocole-relative //evil.com", () => {
    expect(safeNextPath("//evil.example.com")).toBeNull();
  });
  it("rejette le backslash trick /\\evil.com", () => {
    expect(safeNextPath("/\\evil.example.com")).toBeNull();
  });
  it("rejette tout backslash dans le chemin", () => {
    expect(safeNextPath("/foo\\bar")).toBeNull();
  });
  it("rejette un double-slash interne avec schéma", () => {
    expect(safeNextPath("//evil\\")).toBeNull();
  });
  it("rejette les valeurs non-chaînes et vides", () => {
    expect(safeNextPath(null)).toBeNull();
    expect(safeNextPath(undefined)).toBeNull();
    expect(safeNextPath("")).toBeNull();
    expect(safeNextPath(42 as unknown as string)).toBeNull();
  });
  it("rejette un chemin contenant un schéma après un slash", () => {
    expect(safeNextPath("/https://evil.example.com")).toBeNull();
  });
});
