import { describe, expect, it } from "vitest";
import { banco } from "./fixture";
import type { Partita, Sessione } from "./modelli";
import { classifica, squadraDiTurno } from "./punteggi";

const ordine = (p: Partita) => classifica(p).map((r) => [r.squadra, r.posizione]);

describe("CA-16 fine senza parità", () => {
  it("finisce dopo l'ultimo giro", () => {
    const b = banco();
    const s = b.turnoDa(b.turnoDa(b.nuova({ giri: 1 }), 1), 2);
    expect(s.partita.fase.tipo).toBe("fine");
    expect(ordine(s.partita)).toEqual([[1, 1], [0, 2]]);
  });
  it("una parità non in testa non porta allo spareggio", () => {
    const b = banco();
    const s = [3, 1, 1].reduce((x, n) => b.turnoDa(x, n), b.nuova({ giri: 1, squadre: ["A", "B", "C"] }));
    expect(s.partita.fase.tipo).toBe("fine");
    expect(ordine(s.partita)).toEqual([[0, 1], [1, 2], [2, 2]]);
  });
});

describe("CA-17 spareggio", () => {
  it("giocano solo le squadre pari in testa", () => {
    const b = banco();
    let s: Sessione = [2, 1, 2].reduce((x, n) => b.turnoDa(x, n), b.nuova({ giri: 1, squadre: ["A", "B", "C"] }));
    expect(s.partita.fase.tipo).toBe("pronti");
    expect(s.partita.spareggi).toEqual([[0, null, 0]]);
    expect(squadraDiTurno(s.partita)).toBe(0);
    s = b.turnoDa(s, 0);
    expect(squadraDiTurno(s.partita)).toBe(2);
    s = b.turnoDa(s, 1);
    expect(s.partita.fase.tipo).toBe("fine");
    expect(ordine(s.partita)).toEqual([[2, 1], [0, 2], [1, 3]]);
  });
  it("si ripete, restringendosi, finché resta una sola squadra", () => {
    const b = banco();
    let s: Sessione = [1, 1, 1].reduce((x, n) => b.turnoDa(x, n), b.nuova({ giri: 1, squadre: ["A", "B", "C"] }));
    s = [2, 0, 2].reduce((x, n) => b.turnoDa(x, n), s);
    expect(s.partita.spareggi).toEqual([[2, 0, 2], [0, null, 0]]);
    s = [1, 1].reduce((x, n) => b.turnoDa(x, n), s);
    expect(s.partita.spareggi).toHaveLength(3);
    s = [0, 1].reduce((x, n) => b.turnoDa(x, n), s);
    expect(s.partita.fase.tipo).toBe("fine");
    expect(ordine(s.partita)).toEqual([[2, 1], [0, 2], [1, 3]]);
  });
  it("uno spareggio negativo non fa scendere sotto la terza squadra (D1)", () => {
    const b = banco();
    let s: Sessione = [2, 2, 1].reduce((x, n) => b.turnoDa(x, n), b.nuova({ giri: 1, squadre: ["A", "B", "C"] }));
    s = [-3, -2].reduce((x, n) => b.turnoDa(x, n), s);
    expect(s.partita.punteggi).toEqual([2, 2, 1]);
    expect(ordine(s.partita)).toEqual([[1, 1], [0, 2], [2, 3]]);
  });
});

it("CA-18 chi perde lo spareggio a pari punti condivide la posizione", () => {
  const b = banco();
  let s: Sessione = [1, 1, 1].reduce((x, n) => b.turnoDa(x, n), b.nuova({ giri: 1, squadre: ["A", "B", "C"] }));
  s = [0, 2, 0].reduce((x, n) => b.turnoDa(x, n), s);
  expect(classifica(s.partita)).toEqual([
    { squadra: 1, posizione: 1, punti: 1, spareggi: [2] },
    { squadra: 0, posizione: 2, punti: 1, spareggi: [0] },
    { squadra: 2, posizione: 2, punti: 1, spareggi: [0] },
  ]);
});
