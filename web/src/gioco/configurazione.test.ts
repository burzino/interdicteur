import { describe, expect, it } from "vitest";
import { configurazioneDefault, erroreConfigurazione, nomiDoppi, nomiEffettivi, normalizza } from "./configurazione";
import { banco } from "./fixture";

const base = configurazioneDefault(["a"]);

describe("CA-01 squadre", () => {
  it("accetta da 2 a 4 squadre", () => {
    const con = (n: number) => erroreConfigurazione({ ...base, squadre: Array.from({ length: n }, () => "") });
    expect([1, 2, 3, 4, 5].map(con)).toEqual(["numero-squadre", null, null, null, "numero-squadre"]);
  });
  it("un nome vuoto diventa Squadra n", () => {
    expect(nomiEffettivi(["  ", " I  Lupi "])).toEqual(["Squadra 1", "I Lupi"]);
    expect(banco().nuova({ squadre: ["", "Lupi"] }).partita.config.squadre).toEqual(["Squadra 1", "Lupi"]);
  });
  it("i nomi doppi bloccano, ignorando maiuscole e accenti", () => {
    expect(nomiDoppi(["Città", "Lupi", "citta"])).toEqual([2]);
    expect(nomiDoppi(["Squadra 2", ""])).toEqual([1]);
    expect(erroreConfigurazione({ ...base, squadre: ["Lupi", "LUPI "] })).toBe("nomi-doppi");
  });
});

it("CA-02 valori predefiniti", () => {
  expect(base).toEqual({
    squadre: ["Squadra 1", "Squadra 2"],
    durata: 60,
    giri: 4,
    passa: 3,
    penalita: true,
    categorie: ["a"],
  });
});

it("CA-03 senza categorie non si inizia", () => {
  expect(erroreConfigurazione({ ...base, categorie: [] })).toBe("nessuna-categoria");
  expect(() => banco().nuova({ categorie: [] })).toThrow();
});

it("normalizza ignora accenti, maiuscole e spazi", () => {
  expect(normalizza("  Caffè  LATTE ")).toBe("caffe latte");
});
