import { describe, expect, it } from "vitest";
import { casualeDaSeme } from "../gioco/casuale";
import { OPZIONI_DEFAULT, type EsitoTurno, type Opzioni, type PartitaBigliettini } from "./modelli";
import * as B from "./partita";

const DUE = [["a1", "a2"], ["b1", "b2"]];

function banco(opz: Partial<Opzioni> = {}, squadre: string[][] = DUE, n = 6, seme = 1) {
  let ora = 1_000_000;
  const caso = casualeDaSeme(seme);
  const testi = Array.from({ length: n }, (_, i) => `testo ${i}`);
  const p0 = B.creaPartita({ ...OPZIONI_DEFAULT, passa: null, ...opz }, squadre, testi, caso, ora);
  const avanza = (ms: number) => (ora += ms);
  const avvia = (p: PartitaBigliettini) => (avanza(500), B.inizia(p, ora, caso));
  const segna = (p: PartitaBigliettini, ...esiti: EsitoTurno[]) =>
    esiti.reduce((x, esito) => {
      avanza(500);
      const f = x.fase;
      if (f.tipo !== "turno") throw new Error(`segna in ${f.tipo}`);
      return B.segna(x, { bigliettino: f.inMano, mossa: f.giocate.length, esito }, ora, caso);
    }, p);
  const scadi = (p: PartitaBigliettini) => (avanza(90_000), B.aggiorna(p, ora));
  const conferma = (p: PartitaBigliettini) => (avanza(1_000), B.conferma(p, ora));
  /** Turno intero; se il sacchetto non e' finito scade il tempo. */
  const turno = (p: PartitaBigliettini, ...esiti: EsitoTurno[]) => conferma(scadi(segna(avvia(p), ...esiti)));
  return { p0, caso, ora: () => ora, avanza, avvia, segna, scadi, conferma, turno };
}
const ok = (n: number) => Array.from({ length: n }, (): EsitoTurno => "indovinato");
function fase<T extends PartitaBigliettini["fase"]["tipo"]>(p: PartitaBigliettini, tipo: T) {
  if (p.fase.tipo !== tipo) throw new Error(`Fase ${p.fase.tipo}, attesa ${tipo}`);
  return p.fase as Extract<PartitaBigliettini["fase"], { tipo: T }>;
}

describe("CA-31 rotazione", () => {
  it("squadre alternate e suggeritore a rotazione, con squadre diseguali", () => {
    const b = banco({}, [["a1", "a2", "a3"], ["b1", "b2"], ["c1", "c2", "c3", "c4"]]);
    let p = b.p0;
    const ordine: string[] = [];
    for (let i = 0; i < 13; i++) {
      ordine.push(B.suggeritore(p));
      p = b.turno(p);
    }
    expect(ordine).toEqual(["a1", "b1", "c1", "a2", "b2", "c2", "a3", "b1", "c3", "a1", "b2", "c4", "a2"]);
  });
  it("CA-43 saltare passa al compagno successivo e invalida i messaggi del turno saltato", () => {
    const b = banco();
    const p = B.salta(b.p0, b.ora());
    expect([B.suggeritore(p), p.squadraDiTurno, p.turno]).toEqual(["a2", 0, 2]);
    const dopo = b.turno(p);
    expect(B.suggeritore(dopo)).toBe("b1");
    expect(B.salta(b.avvia(dopo), b.ora()).fase.tipo).toBe("turno");
  });
});

describe("CA-32 manche", () => {
  it("stessi bigliettini in ogni manche; la successiva parte dalla squadra dopo", () => {
    const b = banco();
    let p = b.p0;
    const tutti = p.bigliettini.map((x) => x.id).sort();
    p = b.turno(p, ...ok(4));
    expect(B.rimasti(p)).toBe(2);
    const finito = b.segna(b.avvia(p), ...ok(2));
    expect(fase(finito, "riepilogo").scaduto).toBeNull();
    expect(finito.manche).toBe(0);
    p = b.conferma(finito);
    expect([p.manche, p.squadraDiTurno, B.rimasti(p)]).toEqual([1, 0, 6]);
    expect([...p.sacchetto].sort()).toEqual(tutti);
    expect(p.punti).toEqual([[4, 2], [0, 0], [0, 0]]);
  });
  it("dopo l'ultima manche la partita finisce", () => {
    const b = banco({ manche: ["mimo"] });
    const p = b.conferma(b.segna(b.avvia(b.p0), ...ok(6)));
    expect(p.fase.tipo).toBe("fine");
    expect(p.punti).toEqual([[6, 0]]);
  });
  it("in una manche ogni bigliettino si indovina una volta sola", () => {
    const b = banco({}, DUE, 20, 9);
    let p = b.p0;
    const usciti: string[] = [];
    while (p.manche === 0) {
      const r = b.scadi(b.segna(b.avvia(p), ...ok(Math.min(3, B.rimasti(p)))));
      usciti.push(...fase(r, "riepilogo").giocate.map((g) => g.id));
      p = b.conferma(r);
    }
    expect(usciti).toHaveLength(20);
    expect(new Set(usciti).size).toBe(20);
  });
});

describe("CA-33 azioni", () => {
  it("passati ed errati non tornano nel turno finché ce ne sono altri, poi sì", () => {
    for (let seme = 1; seme <= 30; seme++) {
      const b = banco({}, DUE, 4, seme);
      let p = b.segna(b.avvia(b.p0), "passato", "errore", "indovinato");
      const [passato, errato] = fase(p, "turno").giocate.map((g) => g.id);
      expect([passato, errato]).not.toContain(fase(p, "turno").inMano);
      p = b.segna(p, "indovinato");
      expect([passato, errato]).toContain(fase(p, "turno").inMano);
      const primo = fase(p, "turno").inMano;
      p = b.segna(p, "passato");
      expect(fase(p, "turno").inMano).not.toBe(primo);
    }
  });
  it("con un solo bigliettino rimasto si ripesca lo stesso", () => {
    const b = banco({}, DUE, 1);
    const p = b.segna(b.avvia(b.p0), "passato", "errore", "indovinato");
    expect(fase(p, "riepilogo").giocate.map((g) => g.id)).toEqual(["b1", "b1", "b1"]);
    expect(b.conferma(p).manche).toBe(1);
  });
  it.each([0, 1, 3] as const)("limite di %i Passa; l'errore non ne consuma", (passa) => {
    const b = banco({ passa });
    const p = b.segna(b.avvia(b.p0), "errore", ...Array.from({ length: passa }, (): EsitoTurno => "passato"));
    expect(B.passaRimasti(p)).toBe(0);
    expect(b.segna(p, "passato")).toBe(p);
    expect(b.segna(p, "errore")).not.toBe(p);
  });
  it("penalità facoltativa, punteggio anche negativo", () => {
    for (const [penalita, atteso] of [[false, 1], [true, -1]] as const) {
      const b = banco({ penalita });
      expect(b.turno(b.p0, "errore", "errore", "indovinato", "passato").punti[0]).toEqual([atteso, 0]);
    }
  });
});

describe("CA-34 scadenza", () => {
  it("il bigliettino in mano torna nel sacchetto", () => {
    const b = banco();
    const p = b.segna(b.avvia(b.p0), "indovinato");
    const inMano = fase(p, "turno").inMano;
    const r = b.scadi(p);
    expect(fase(r, "riepilogo").scaduto).toBe(inMano);
    expect(b.conferma(r).sacchetto).toContain(inMano);
    expect(B.rimasti(b.conferma(r))).toBe(5);
  });
  it("un'azione dopo l'istante di fine non conta", () => {
    const b = banco();
    const p = b.avvia(b.p0);
    b.avanza(45_000);
    const r = B.segna(p, { bigliettino: fase(p, "turno").inMano, mossa: 0, esito: "indovinato" }, b.ora(), b.caso);
    expect(fase(r, "riepilogo").giocate).toEqual([]);
  });
});

describe("CA-35 correzioni", () => {
  it("l'ultimo bigliettino corretto riapre la manche", () => {
    const b = banco({}, DUE, 2);
    const r = b.segna(b.avvia(b.p0), ...ok(2));
    const corretto = B.correggi(r, 1, "passato");
    expect(corretto.manche).toBe(0);
    const p = b.conferma(corretto);
    expect([p.manche, B.rimasti(p), p.punti[0][0], p.squadraDiTurno]).toEqual([0, 1, 1, 1]);
    expect(p.sacchetto).toEqual([fase(r, "riepilogo").giocate[1].id]);
  });
  it("una correzione può anche finire la manche", () => {
    const b = banco({}, DUE, 2);
    // il primo indovinato, il secondo passato e in mano allo scadere
    const r = b.scadi(b.segna(b.avvia(b.p0), "indovinato", "passato"));
    expect(b.conferma(r).manche).toBe(0);
    expect(b.conferma(B.correggi(r, 1, "indovinato")).manche).toBe(1);
  });
  it("un bigliettino ripescato non vale due punti (D16)", () => {
    const b = banco({}, DUE, 1);
    const r = b.segna(b.avvia(b.p0), "passato", "indovinato");
    const c = B.correggi(r, 0, "indovinato");
    expect(fase(c, "riepilogo").giocate.map((g) => g.esito)).toEqual(["indovinato", "passato"]);
    expect(b.conferma(c).punti[0][0]).toBe(1);
  });
  it("solo nel riepilogo, solo righe esistenti", () => {
    const b = banco();
    const t = b.segna(b.avvia(b.p0), "indovinato");
    expect(B.correggi(t, 0, "errore")).toBe(t);
    const r = b.scadi(t);
    expect(B.correggi(r, 3, "errore")).toBe(r);
  });
});

describe("CA-40 doppi tocchi", () => {
  it("la stessa mossa non conta due volte, neanche se si ripesca lo stesso bigliettino", () => {
    const b = banco({}, DUE, 1);
    const p = b.avvia(b.p0);
    b.avanza(500);
    const azione = { bigliettino: "b1", mossa: 0, esito: "passato" } as const;
    const dopo = B.segna(p, azione, b.ora(), b.caso);
    b.avanza(5_000);
    expect(B.segna(dopo, azione, b.ora(), b.caso)).toBe(dopo);
  });
  it("un tocco troppo ravvicinato sul bigliettino nuovo è ignorato, come la conferma immediata", () => {
    const b = banco();
    const p = b.segna(b.avvia(b.p0), "indovinato");
    b.avanza(499);
    expect(B.segna(p, { bigliettino: fase(p, "turno").inMano, mossa: 1, esito: "errore" }, b.ora(), b.caso)).toBe(p);
    const r = b.scadi(p);
    expect(B.conferma(r, b.ora())).toBe(r);
  });
});

describe("CA-42 pausa e fine anticipata", () => {
  it("la pausa conserva bigliettino e residuo", () => {
    const b = banco();
    const t = b.avvia(b.p0);
    b.avanza(10_000);
    const p = B.pausa(t, b.ora());
    expect(fase(p, "pausa")).toMatchObject({ residuo: 35_000, inMano: fase(t, "turno").inMano });
    b.avanza(999_999);
    expect(B.residuoMs(B.riprendi(p, b.ora()), b.ora())).toBe(35_000);
  });
  it("terminare tiene gli esiti già segnati e passa alla squadra dopo", () => {
    const b = banco();
    const t = b.segna(b.avvia(b.p0), "indovinato");
    expect(B.termina(t, b.ora())).toBe(t);
    const p = B.termina(B.pausa(t, b.ora()), b.ora());
    expect([p.punti[0][0], p.squadraDiTurno, p.fase.tipo, B.rimasti(p)]).toEqual([1, 1, "pronti", 5]);
  });
});

it("CA-36 classifica: somma delle manche, parità condivisa", () => {
  expect(B.classificaFinale([[3, 1, 4], [2, 4, 0]])).toEqual([
    { squadra: 0, posizione: 1, punti: 5 },
    { squadra: 1, posizione: 1, punti: 5 },
    { squadra: 2, posizione: 3, punti: 4 },
  ]);
});
