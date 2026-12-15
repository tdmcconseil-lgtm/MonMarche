import { describe, expect, it } from "vitest";
import { joursEnClair, lireJours, prochainesDates } from "@/lib/referentiel/jours";

describe("lireJours", () => {
  it("lit une liste simple", () => {
    expect(lireJours("mar, ven, dim")).toEqual({ jours: [2, 5, 7], incertains: false });
  });
  it("ignore les jours entre parenthèses et signale le doute", () => {
    expect(lireJours("dim (+ jeu ?)")).toEqual({ jours: [7], incertains: true });
  });
  it("signale un texte illisible", () => {
    expect(lireJours("?")).toEqual({ jours: [], incertains: true });
    expect(lireJours("")).toEqual({ jours: [], incertains: true });
  });
  it("accepte les noms longs", () => {
    expect(lireJours("Mardi et vendredi, 8 h-13 h").jours).toEqual([2, 5]);
  });
});

describe("prochainesDates", () => {
  it("donne les dimanches et mardis des deux semaines suivantes", () => {
    const dates = prochainesDates([2, 7], new Date(2026, 11, 15)).map((d) => d.getDate());
    expect(dates).toEqual([20, 22, 27, 29]);
  });
});

it("écrit les jours en clair", () => {
  expect(joursEnClair([2, 5, 7])).toBe("mardi, vendredi et dimanche");
});
