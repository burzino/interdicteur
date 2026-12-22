import { describe, expect, it } from "vitest";
import { banco, fase } from "./fixture";
import { congela, passaRimasti, residuoMs, secondi } from "./partita";
import { puntiTurno, squadraDiTurno } from "./punteggi";

describe("CA-05 pronti e conto alla rovescia", () => {
  it("nessuna carta prima della fine del conto", () => {
    const b = banco();
    const s = b.nuova();
    expect(s.partita.fase).toEqual({ tipo: "pronti", da: b.orologio() });
    b.avanza(500);
    const conto = b.motore.inizia(s);
    expect(conto.partita.fase).toEqual({ tipo: "conto", fine: b.orologio() + 3000 });
    expect(conto.usate).toEqual([]);
    b.avanza(2999);
    expect(b.motore.aggiorna(conto)).toBe(conto);
    b.avanza(1);
    const turno = b.motore.aggiorna(conto);
    expect(fase(turno, "turno").fine - b.orologio()).toBe(60_000);
    expect(turno.usate).toEqual([fase(turno, "turno").carta]);
  });
  it.each([30, 60, 90, 120] as const)("durata di %i secondi", (durata) => {
    const b = banco();
    expect(residuoMs(b.avviaTurno(b.nuova({ durata })).partita.fase, b.orologio())).toBe(durata * 1000);
  });
});

it("CA-06 il residuo dipende dall'istante di fine, non dal numero di aggiornamenti", () => {
  const b = banco();
  const s = b.avviaTurno(b.nuova());
  b.avanza(42_300); // nessun aggiornamento nel frattempo
  expect(b.motore.aggiorna(s)).toBe(s);
  expect(residuoMs(s.partita.fase, b.orologio())).toBe(17_700);
  expect(secondi(17_700)).toBe(18);
});

describe("CA-07 esiti", () => {
  it("ogni esito mostra una carta nuova e si registra", () => {
    const b = banco();
    const s0 = b.avviaTurno(b.nuova());
    const s1 = b.gioca(s0, "indovinata", "vietata", "passata");
    const f = fase(s1, "turno");
    expect(f.giocate.map((g) => g.esito)).toEqual(["indovinata", "vietata", "passata"]);
    expect(new Set([...f.giocate.map((g) => g.id), f.carta]).size).toBe(4);
    expect(f.fine).toBe(fase(s0, "turno").fine);
  });
  it("+1, −1 e 0; senza penalità la vietata vale 0", () => {
    const giocate = (["indovinata", "indovinata", "vietata", "passata"] as const).map((esito, i) => ({ id: `${i}`, esito }));
    expect(puntiTurno(giocate, true)).toBe(1);
    expect(puntiTurno(giocate, false)).toBe(2);
  });
  it("il punteggio può essere negativo (D2)", () => {
    const b = banco();
    expect(b.turnoDa(b.nuova(), -2).partita.punteggi).toEqual([-2, 0]);
  });
});

describe("CA-08 passa", () => {
  it.each([0, 1, 3, 5] as const)("limite %i", (passa) => {
    const b = banco();
    const s = b.gioca(b.avviaTurno(b.nuova({ passa })), ...Array.from({ length: passa }, () => "passata" as const));
    expect(fase(s, "turno").giocate).toHaveLength(passa);
    expect(b.gioca(s, "passata")).toBe(s);
    expect(fase(b.gioca(s, "indovinata"), "turno").giocate).toHaveLength(passa + 1);
  });
  it("illimitati", () => {
    const b = banco();
    const s = b.gioca(b.avviaTurno(b.nuova({ passa: null })), ...Array.from({ length: 30 }, () => "passata" as const));
    expect(fase(s, "turno").giocate).toHaveLength(30);
    expect(passaRimasti(null, fase(s, "turno").giocate)).toBe(Infinity);
  });
  it("il limite riparte a ogni turno", () => {
    const b = banco();
    const s = b.avviaTurno(b.turno(b.nuova({ passa: 1 }), "passata"));
    expect(fase(b.gioca(s, "passata"), "turno").giocate).toHaveLength(1);
  });
});

describe("CA-09 scadenza", () => {
  it("la carta in corso vale 0", () => {
    const b = banco();
    const s = b.gioca(b.avviaTurno(b.nuova()), "indovinata");
    const inCorso = fase(s, "turno").carta;
    const finito = b.scadi(s);
    expect(fase(finito, "riepilogo").scaduta).toBe(inCorso);
    expect(b.conferma(finito).partita.punteggi).toEqual([1, 0]);
  });
  it("un tocco dopo l'istante di fine non conta, anche senza aggiornamenti", () => {
    const b = banco();
    const s = b.avviaTurno(b.nuova());
    b.avanza(60_000);
    expect(fase(b.motore.segna(s, "indovinata"), "riepilogo").giocate).toEqual([]);
  });
});

describe("CA-10 doppi tocchi", () => {
  it("il secondo tocco ravvicinato è ignorato", () => {
    const b = banco();
    const s = b.gioca(b.avviaTurno(b.nuova()), "indovinata");
    b.avanza(499);
    expect(b.motore.segna(s, "indovinata")).toBe(s);
    b.avanza(1);
    expect(b.motore.segna(s, "indovinata")).not.toBe(s);
  });
  it("Conferma e Inizia ignorano il tocco destinato alla schermata precedente", () => {
    const b = banco();
    const finito = b.scadi(b.avviaTurno(b.nuova()));
    expect(b.motore.conferma(finito)).toBe(finito);
    const pronti = b.conferma(finito);
    expect(b.motore.inizia(pronti)).toBe(pronti);
  });
  it("un orologio spostato indietro non blocca i pulsanti", () => {
    const b = banco();
    const s = b.avviaTurno(b.nuova());
    b.avanza(-3_600_000);
    expect(b.motore.segna(s, "indovinata")).not.toBe(s);
  });
});

describe("CA-11 pausa", () => {
  it("ferma il tempo e riprende la stessa carta", () => {
    const b = banco();
    const s = b.gioca(b.avviaTurno(b.nuova()), "indovinata");
    b.avanza(9_500);
    const pausa = b.motore.pausa(s);
    expect(fase(pausa, "pausa")).toMatchObject({ residuo: 50_000, carta: fase(s, "turno").carta });
    b.avanza(3_600_000);
    expect(b.motore.aggiorna(pausa)).toBe(pausa);
    expect(b.motore.segna(pausa, "indovinata")).toBe(pausa);
    const ripreso = fase(b.motore.riprendi(pausa), "turno");
    expect(ripreso.fine - b.orologio()).toBe(50_000);
    expect(ripreso.giocate).toEqual(fase(s, "turno").giocate);
  });
  it("se il tempo era già scaduto si va al riepilogo, non in pausa", () => {
    const b = banco();
    const s = b.avviaTurno(b.nuova());
    b.avanza(60_001);
    expect(b.motore.pausa(s).partita.fase.tipo).toBe("riepilogo");
  });
  it("il conto torna a Pronti senza aver pescato (D6)", () => {
    const b = banco();
    b.avanza(0);
    const s = b.nuova();
    b.avanza(500);
    const p = b.motore.pausa(b.motore.inizia(s));
    expect(p.partita.fase.tipo).toBe("pronti");
    expect(p.usate).toEqual([]);
  });
  it("congela non tocca le fasi ferme", () => {
    const b = banco();
    const s = b.scadi(b.avviaTurno(b.nuova()));
    expect(congela(s.partita, b.orologio())).toBe(s.partita);
  });
});

describe("CA-14 riepilogo", () => {
  it("la correzione cambia i punti del turno; il punteggio solo con la conferma", () => {
    const b = banco();
    const s = b.scadi(b.gioca(b.avviaTurno(b.nuova()), "indovinata", "vietata"));
    const corretto = b.motore.correggi(s, 1, "indovinata");
    expect(puntiTurno(fase(corretto, "riepilogo").giocate, true)).toBe(2);
    expect(corretto.partita.punteggi).toEqual([0, 0]);
    expect(b.conferma(corretto).partita.punteggi).toEqual([2, 0]);
  });
  it("si può segnare Passata oltre il limite (D4); indici inesistenti ignorati", () => {
    const b = banco();
    const s = b.scadi(b.gioca(b.avviaTurno(b.nuova({ passa: 0 })), "indovinata"));
    expect(fase(b.motore.correggi(s, 0, "passata"), "riepilogo").giocate[0].esito).toBe("passata");
    expect(b.motore.correggi(s, 5, "passata")).toBe(s);
  });
  it("una seconda conferma non assegna altri punti", () => {
    const b = banco();
    const s = b.turnoDa(b.nuova(), 1);
    expect(b.conferma(s)).toBe(s);
  });
});

it("CA-15 tutte le squadre giocano gli stessi turni, in ordine", () => {
  const b = banco();
  let s = b.nuova({ squadre: ["A", "B", "C"], giri: 3 });
  const turni: number[] = [];
  while (s.partita.fase.tipo !== "fine") {
    turni.push(squadraDiTurno(s.partita));
    s = b.turnoDa(s, turni.at(-1) === 0 ? 1 : 0);
  }
  expect(turni).toEqual([0, 1, 2, 0, 1, 2, 0, 1, 2]);
});

it("CA-19 rivincita: stesse opzioni, punti a zero, solo a partita finita", () => {
  const b = banco();
  const inizio = b.nuova({ giri: 1, durata: 30, squadre: ["Lupi", "Orsi"] });
  expect(b.motore.rivincita(inizio)).toBe(inizio);
  const finita = b.turnoDa(b.turnoDa(inizio, 2), 1);
  const r = b.motore.rivincita(finita);
  expect(r.partita.config).toEqual(finita.partita.config);
  expect(r.partita).toMatchObject({ punteggi: [0, 0], spareggi: [], giro: 1, posizione: 0 });
  expect(r.usate).toBe(finita.usate);
});
