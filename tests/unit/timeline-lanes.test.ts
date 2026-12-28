import { describe, expect, it } from "vitest";
import { assignLanes } from "@/lib/utils";

describe("assignLanes — empilement des créneaux qui se chevauchent", () => {
  it("des créneaux disjoints restent sur une seule ligne", () => {
    const { items, lanes } = assignLanes([
      { startTime: "09:00", endTime: "10:00", id: "a" },
      { startTime: "10:00", endTime: "11:00", id: "b" },
      { startTime: "14:00", endTime: "15:00", id: "c" },
    ]);
    expect(lanes).toBe(1);
    expect(items.map((i) => i.id)).toEqual(["a", "b", "c"]);
    expect(items.every((i) => i.lane === 0)).toBe(true);
  });

  it("deux créneaux identiques (8h–10h) s'empilent sur 2 lignes", () => {
    const { items, lanes } = assignLanes([
      { startTime: "08:00", endTime: "10:00", id: "a" },
      { startTime: "08:00", endTime: "10:00", id: "b" },
    ]);
    expect(lanes).toBe(2);
    expect(new Set(items.map((i) => i.lane)).size).toBe(2);
  });

  it("un chevauchement partiel empile aussi", () => {
    const { items, lanes } = assignLanes([
      { startTime: "09:00", endTime: "12:00", id: "a" },
      { startTime: "11:00", endTime: "13:00", id: "b" },
    ]);
    expect(lanes).toBe(2);
    expect(items[0].lane).toBe(0);
    expect(items[1].lane).toBe(1);
  });

  it("trois réunions simultanées (8h–10h ×3) → 3 lignes", () => {
    const { lanes } = assignLanes([
      { startTime: "08:00", endTime: "10:00", id: "a" },
      { startTime: "08:00", endTime: "09:30", id: "b" },
      { startTime: "08:30", endTime: "10:00", id: "c" },
    ]);
    expect(lanes).toBe(3);
  });

  it("réutilise une ligne libérée (créneaux en cascade)", () => {
    const { items, lanes } = assignLanes([
      { startTime: "08:00", endTime: "09:00", id: "a" },
      { startTime: "08:00", endTime: "10:00", id: "b" },
      { startTime: "09:00", endTime: "10:00", id: "c" }, // ligne 0 libérée à 09:00
    ]);
    expect(lanes).toBe(2);
    expect(items.find((i) => i.id === "c")?.lane).toBe(0);
  });

  it("une liste vide reste exploitable (1 ligne, aucun item)", () => {
    const { items, lanes } = assignLanes([]);
    expect(items).toEqual([]);
    expect(lanes).toBe(1);
  });

  it("tri par heure de début (ordre d'entrée indifférent)", () => {
    const { items } = assignLanes([
      { startTime: "14:00", endTime: "15:00", id: "c" },
      { startTime: "08:00", endTime: "09:00", id: "a" },
    ]);
    expect(items[0].id).toBe("a");
  });
});
