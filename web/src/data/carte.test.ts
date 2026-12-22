import { describe, expect, it } from "vitest";
import { normalizza } from "../gioco/configurazione";
import { CARTE, CATEGORIE, ID_CATEGORIE, VERSIONE_CARTE } from "./carte";

const doppioni = (v: readonly string[]) => v.filter((x, i) => v.indexOf(x) !== i);

describe("CA-21 carte.json", () => {
  it("ha una versione", () => {
    expect(Number.isInteger(VERSIONE_CARTE) && VERSIONE_CARTE >= 1).toBe(true);
  });
  it("almeno 300 carte in almeno 8 categorie bilanciate", () => {
    expect(CARTE.length).toBeGreaterThanOrEqual(300);
    expect(CATEGORIE.length).toBeGreaterThanOrEqual(8);
    const quante = ID_CATEGORIE.map((id) => CARTE.filter((c) => c.categoria === id).length);
    expect(Math.max(...quante) / Math.min(...quante)).toBeLessThanOrEqual(1.3);
  });
  it("id e categorie unici, categorie valide", () => {
    expect(doppioni(CARTE.map((c) => c.id))).toEqual([]);
    expect(doppioni(ID_CATEGORIE)).toEqual([]);
    expect(CARTE.filter((c) => !ID_CATEGORIE.includes(c.categoria))).toEqual([]);
  });
  it("parole non vuote e senza doppioni", () => {
    const parole = CARTE.map((c) => normalizza(c.parola));
    expect(parole.filter((p) => p === "")).toEqual([]);
    expect(doppioni(parole)).toEqual([]);
  });
  it("5 vietate distinte, non vuote e diverse dalla parola", () => {
    const sbagliate = CARTE.filter((c) => {
      const v = c.vietate.map(normalizza);
      return v.length !== 5 || new Set(v).size !== 5 || v.includes("") || v.includes(normalizza(c.parola));
    });
    expect(sbagliate).toEqual([]);
  });
  it("nessuna vietata contiene la parola: sarebbe già vietata", () => {
    const sprecate = CARTE.filter((c) => c.vietate.some((v) => ` ${normalizza(v)} `.includes(` ${normalizza(c.parola)} `)));
    expect(sprecate).toEqual([]);
  });
});
