import { expect, it } from "vitest";
import { erroriConsegna, ripulisci } from "./scrittura";

it("CA-29 vuoti, invisibili e troppo lunghi", () => {
  expect(erroriConsegna(["ok", "   ", "\u200b\u200b", "x".repeat(41), "x".repeat(40)], [])).toEqual([
    { indice: 1, motivo: "vuoto" },
    { indice: 2, motivo: "vuoto" },
    { indice: 3, motivo: "lungo" },
  ]);
});
it("CA-29 doppioni nella stanza e nella stessa consegna", () => {
  expect(erroriConsegna(["  CAFFE  latte", "Nuovo", "nuovò"], ["Caffè latte"])).toEqual([
    { indice: 0, motivo: "presente" },
    { indice: 2, motivo: "presente" },
  ]);
});
it("ripulisce spazi, a capo e caratteri di controllo", () => {
  expect(ripulisci("  un\n\tdue \u0007 tre ")).toBe("un due tre");
});
