import { expect, it } from "vitest";
import { formaterSiret, siretValide } from "@/lib/siret";
import { lireEuros } from "@/lib/format";

it("contrôle la clé d'un SIRET", () => {
  expect(siretValide("732 829 320 00074")).toBe(true);
  expect(siretValide("732 829 320 00075")).toBe(false);
  expect(siretValide("1234")).toBe(false);
});

it("met en forme un SIRET", () => {
  expect(formaterSiret("73282932000074")).toBe("732 829 320 00074");
});

it("lit un prix saisi", () => {
  expect(lireEuros("26,90")).toBe(2690);
  expect(lireEuros("3.4 €")).toBe(340);
  expect(lireEuros("abc")).toBeNull();
});
