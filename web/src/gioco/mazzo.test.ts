import { describe, expect, it } from "vitest";
import { casualeDaSeme } from "./casuale";
import { banco, carteFinte, CATEGORIE, fase } from "./fixture";
import { carteRimaste, pesca } from "./mazzo";
import type { Sessione } from "./modelli";

const carte = carteFinte(10);

function pescaN(n: number, usate: readonly string[] = [], categorie = CATEGORIE) {
  const caso = casualeDaSeme(7);
  const uscite: string[] = [];
  let viste = usate;
  for (let i = 0; i < n; i++) {
    const p = pesca(carte, categorie, viste, [], caso);
    uscite.push(p.id);
    viste = p.usate;
  }
  return { uscite, viste };
}

describe("CA-20 mazzo", () => {
  it("nessuna ripetizione finché il mazzo non è finito", () => {
    expect(new Set(pescaN(20).uscite).size).toBe(20);
  });
  it("pesca solo dalle categorie scelte", () => {
    expect(pescaN(10, [], ["b"]).uscite.every((id) => id.startsWith("b-"))).toBe(true);
  });
  it("finito il mazzo rimescola, senza toccare le altre categorie", () => {
    const usate = [...carte.map((c) => c.id)];
    const p = pesca(carte, ["a"], usate, ["a-1", "a-2"], casualeDaSeme(1));
    expect(["a-1", "a-2"]).not.toContain(p.id);
    expect(carteRimaste(carte, ["b"], p.usate).rimaste).toBe(0);
    expect(carteRimaste(carte, ["a"], p.usate)).toEqual({ rimaste: 7, totali: 10 });
  });
  it("un turno più lungo del mazzo non si blocca e non ripete l'ultima carta", () => {
    const ids = carte.filter((c) => c.categoria === "a").map((c) => c.id);
    for (let seme = 0; seme < 50; seme++) {
      expect(pesca(carte, ["a"], ids, ids, casualeDaSeme(seme)).id).not.toBe(ids.at(-1));
    }
    const sola = [carte[0]];
    expect(pesca(sola, ["a"], ["a-0"], ["a-0"], casualeDaSeme(1)).id).toBe("a-0");
  });
  it("le carte non si ripetono neanche tra partite diverse", () => {
    const b = banco(carteFinte(8));
    const viste: string[] = [];
    let s: Sessione = b.nuova({ giri: 1 });
    for (let partita = 0; partita < 2; partita++) {
      for (let k = 0; k < 2; k++) {
        const finito = b.scadi(b.gioca(b.avviaTurno(s), ...(k === 0 ? (["indovinata", "indovinata"] as const) : (["passata"] as const))));
        const f = fase(finito, "riepilogo");
        viste.push(...f.giocate.map((g) => g.id), f.scaduta);
        s = b.conferma(finito);
      }
      expect(s.partita.fase.tipo).toBe("fine");
      s = b.motore.rivincita(s);
    }
    expect(viste).toHaveLength(10);
    expect(new Set(viste).size).toBe(10);
  });
});
