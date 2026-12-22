import { describe, expect, it } from "vitest";
import { OPZIONI_DEFAULT, type Opzioni } from "../bigliettini/modelli";
import { suggeritore } from "../bigliettini/partita";
import { casualeDaSeme } from "../gioco/casuale";
import { PROTOCOLLO, type MessaggioHost } from "./contratto";
import {
  blocco,
  comanda,
  connessioneCaduta,
  CONNESSIONE_HOST as HOST,
  creaStanza,
  gestisci,
  vistaDi,
  type Comando,
  type Risultato,
  type Stanza,
} from "./stanza";

/** Prova la stanza senza rete: tiene l'ora, l'ultima uscita e tutti i messaggi usciti. */
class Banco {
  ora = 1_000_000;
  s: Stanza;
  ultima: Risultato = null as never;
  tutto: { a: string; messaggio: MessaggioHost; stanza: Stanza }[] = [];
  readonly caso = casualeDaSeme(4);

  constructor(opzioni: Partial<Opzioni> = {}) {
    this.s = creaStanza("ABC234", "Ada", { ...OPZIONI_DEFAULT, aTesta: 2, ...opzioni }, this.caso);
  }
  #prendi(r: Risultato): MessaggioHost[] {
    this.s = r.stanza;
    this.ultima = r;
    this.tutto.push(...r.uscita.map((u) => ({ ...u, stanza: r.stanza })));
    return r.uscita.map((u) => u.messaggio);
  }
  manda(conn: string, m: unknown) {
    return this.#prendi(gestisci(this.s, conn, m, { ora: this.ora, casuale: this.caso }));
  }
  ordina(c: Comando) {
    return this.#prendi(comanda(this.s, c, { ora: this.ora, casuale: this.caso }));
  }
  cade(conn: string) {
    return this.#prendi(connessioneCaduta(this.s, conn, this.ora));
  }
  entra(conn: string, nome: string, token?: string) {
    return this.manda(conn, { tipo: "unisciti", protocollo: PROTOCOLLO, nome, ...(token ? { token } : {}) });
  }
  /** Ada (host) e Bea nella squadra 0, Ciro e Dina nella 1. */
  lobby() {
    this.entra("c1", "Bea");
    this.entra("c2", "Ciro");
    this.entra("c3", "Dina");
    for (const [c, squadra] of [[HOST, 0], ["c1", 0], ["c2", 1], ["c3", 1]] as const) {
      this.manda(c, { tipo: "scegli", squadra });
    }
    return this;
  }
  scrittura() {
    this.lobby().ordina({ tipo: "avviaScrittura" });
    return this;
  }
  consegnaTutti() {
    [HOST, "c1", "c2", "c3"].forEach((c, i) =>
      this.manda(c, { tipo: "consegna", testi: [`segreto-${i}-uno`, `segreto-${i}-due`] }),
    );
    return this;
  }
  partita() {
    this.scrittura().consegnaTutti().ordina({ tipo: "avviaPartita", ancheSenza: false });
    return this;
  }
  get p() {
    if (!this.s.partita) throw new Error("nessuna partita");
    return this.s.partita;
  }
  /** Connessione del suggeritore. */
  get sugg() {
    return Object.entries(this.s.connessioni).find(([, id]) => id === suggeritore(this.p))![0];
  }
  tokenDi(conn: string) {
    return Object.entries(this.s.token).find(([, id]) => id === this.s.connessioni[conn])![0];
  }
  inizia() {
    this.ora += 600;
    this.manda(this.sugg, { tipo: "inizia", turno: this.p.turno });
    return this;
  }
  mano() {
    const f = this.p.fase;
    if (f.tipo !== "turno") throw new Error(f.tipo);
    return { tipo: "segna", turno: this.p.turno, bigliettino: f.inMano, mossa: f.giocate.length } as const;
  }
}

describe("CA-27 opzioni", () => {
  it("si cambiano solo in lobby; meno squadre liberano chi stava in quelle tolte", () => {
    const b = new Banco({ squadre: 3 });
    b.entra("c1", "Bea");
    b.manda("c1", { tipo: "scegli", squadra: 2 });
    b.ordina({ tipo: "opzioni", opzioni: { ...b.s.opzioni, squadre: 2 } });
    expect(b.s.giocatori[1].squadra).toBeNull();
    const w = new Banco().scrittura();
    const prima = w.s;
    w.ordina({ tipo: "opzioni", opzioni: { ...w.s.opzioni, aTesta: 9 } });
    expect(w.s).toBe(prima);
  });
});

describe("CA-28 lobby", () => {
  it("nomi unici, ignorando maiuscole, accenti e spazi", () => {
    const b = new Banco();
    expect(b.entra("c1", " ADÀ ")).toEqual([{ tipo: "errore", motivo: "nome-doppio" }]);
    expect(b.s.giocatori).toHaveLength(1);
  });
  it("al massimo 12 giocatori", () => {
    const b = new Banco();
    for (let i = 1; i < 12; i++) b.entra(`c${i}`, `G${i}`);
    expect(b.entra("c12", "Troppo")).toEqual([{ tipo: "errore", motivo: "piena" }]);
  });
  it("la scrittura parte solo con squadre complete", () => {
    const b = new Banco();
    b.entra("c1", "Bea");
    b.entra("c2", "Ciro");
    b.ordina({ tipo: "avviaScrittura" });
    expect([b.s.fase, blocco(vistaDi(b.s, "g1", b.ora))]).toEqual(["lobby", "senza-squadra"]);
    b.ordina({ tipo: "mescola" });
    expect(blocco(vistaDi(b.s, "g1", b.ora))).toBe("squadra-piccola");
    b.entra("c3", "Dina");
    b.ordina({ tipo: "mescola" });
    expect(b.s.giocatori.map((g) => g.squadra).sort()).toEqual([0, 0, 1, 1]);
    b.ordina({ tipo: "avviaScrittura" });
    expect(b.s.fase).toBe("scrittura");
  });
  it("rimuovere avvisa il giocatore, lo scollega e annulla il token", () => {
    const b = new Banco().lobby();
    const token = b.tokenDi("c2");
    b.ordina({ tipo: "rimuovi", giocatore: "g3" });
    expect(b.ultima.scollega).toEqual(["c2"]);
    expect(b.ultima.uscita[0]).toEqual({ a: "c2", messaggio: { tipo: "chiusa", motivo: "rimosso" } });
    expect(b.entra("c9", "Ciro", token)).toEqual([{ tipo: "errore", motivo: "non-in-stanza" }]);
    b.ordina({ tipo: "rimuovi", giocatore: "g1" });
    expect(b.s.giocatori.map((g) => g.id)).toEqual(["g1", "g2", "g4"]);
  });
});

describe("CA-29 CA-30 scrittura", () => {
  it("doppione: solo il secondo riceve l'errore, e nient'altro", () => {
    const b = new Banco().scrittura();
    b.manda("c1", { tipo: "consegna", testi: ["Torre di Pisa", "Gatto"] });
    b.manda("c2", { tipo: "consegna", testi: ["Cane", " torre  DI pisà "] });
    expect(b.ultima.uscita).toEqual([
      { a: "c2", messaggio: { tipo: "consegnaRifiutata", errori: [{ indice: 1, motivo: "presente" }] } },
    ]);
    expect(Object.keys(b.s.consegne)).toEqual(["g2"]);
  });
  it("l'host rivalida vuoti, lunghezza e quantità", () => {
    const b = new Banco().scrittura();
    expect(b.manda("c1", { tipo: "consegna", testi: ["x".repeat(41)] })).toEqual([
      { tipo: "consegnaRifiutata", errori: [{ indice: 0, motivo: "lungo" }, { indice: 1, motivo: "vuoto" }] },
    ]);
    b.manda("c1", { tipo: "consegna", testi: ["uno", "due", "tre"] });
    expect(b.s.consegne.g2).toEqual(["uno", "due"]);
  });
  it("si ritira e si riconsegna finché l'host non avvia", () => {
    const b = new Banco().scrittura().consegnaTutti();
    b.manda("c1", { tipo: "ritira" });
    expect(vistaDi(b.s, "g1", b.ora).giocatori.map((g) => g.consegnato)).toEqual([true, false, true, true]);
    b.manda("c1", { tipo: "consegna", testi: ["nuovo", "segreto-1-uno"] });
    b.ordina({ tipo: "avviaPartita", ancheSenza: false });
    expect(b.s.fase).toBe("partita");
    const prima = b.s;
    b.manda("c1", { tipo: "ritira" });
    expect(b.s).toBe(prima);
  });
  it("se manca qualcuno serve la conferma; con zero bigliettini non si parte", () => {
    const b = new Banco().scrittura();
    b.ordina({ tipo: "avviaPartita", ancheSenza: true });
    expect(b.s.fase).toBe("scrittura");
    b.manda("c1", { tipo: "consegna", testi: ["uno", "due"] });
    b.ordina({ tipo: "avviaPartita", ancheSenza: false });
    expect(b.s.fase).toBe("scrittura");
    b.ordina({ tipo: "avviaPartita", ancheSenza: true });
    expect(b.p.bigliettini).toHaveLength(2);
  });
  it("si può tornare in lobby per rifare le squadre (D18)", () => {
    const b = new Banco().scrittura().consegnaTutti();
    b.ordina({ tipo: "lobby" });
    expect([b.s.fase, b.s.consegne]).toEqual(["lobby", {}]);
  });
});

describe("CA-38 segretezza dei messaggi", () => {
  /** Testi "segreto-…" presenti in un messaggio, ovunque si trovino. */
  const segreti = (m: unknown) => [...new Set(JSON.stringify(m).match(/segreto-\d-\w+/g) ?? [])].sort();

  it("in tre manche intere ogni testo arriva solo a chi può vederlo, host compreso", () => {
    const b = new Banco({ passa: null }).partita();
    let turni = 0;
    while (b.p.fase.tipo !== "fine") {
      expect(++turni).toBeLessThan(50);
      b.inizia();
      for (const esito of ["passato", "indovinato", "errore", "indovinato"]) {
        if (b.p.fase.tipo !== "turno") break;
        b.ora += 600;
        b.manda(b.sugg, { ...b.mano(), esito });
      }
      const f = b.p.fase;
      if (f.tipo === "turno") {
        // pausa e ripresa, poi scade
        b.manda(b.sugg, { tipo: "pausa", turno: b.p.turno });
        b.manda(b.sugg, { tipo: "riprendi", turno: b.p.turno });
        b.ora += 60_000;
        b.manda(b.sugg, { ...b.mano(), esito: "indovinato" });
      }
      b.manda(b.sugg, { tipo: "correggi", turno: b.p.turno, indice: 0, esito: "passato" });
      b.ora += 1_100;
      b.manda(b.sugg, { tipo: "conferma", turno: b.p.turno });
    }
    b.ordina({ tipo: "rivincita" });

    let visti = 0;
    for (const { a, messaggio, stanza } of b.tutto) {
      const trovati = segreti(messaggio);
      const id = stanza.connessioni[a];
      let ammessi: string[] = [];
      if (stanza.fase === "scrittura") ammessi = [...(stanza.consegne[id] ?? [])];
      const p = stanza.partita;
      if (p && suggeritore(p) === id) {
        const testo = (x: string | null) => p.bigliettini.find((y) => y.id === x)?.testo ?? "";
        if (p.fase.tipo === "turno") ammessi = [testo(p.fase.inMano)];
        if (p.fase.tipo === "riepilogo") ammessi = [...p.fase.giocate.map((g) => testo(g.id)), testo(p.fase.scaduto)];
      }
      expect(trovati.filter((t) => !ammessi.includes(t))).toEqual([]);
      visti += trovati.length;
    }
    expect(visti).toBeGreaterThan(50); // il controllo ha davvero trovato dei testi
  });

  it("in pausa non lo vede nessuno, neanche il suggeritore", () => {
    const b = new Banco().partita().inizia();
    const uscita = b.manda(b.sugg, { tipo: "pausa", turno: b.p.turno });
    expect(uscita).toHaveLength(4);
    expect(segreti(uscita)).toEqual([]);
  });

  it("nessun token degli altri nelle viste", () => {
    const b = new Banco().lobby();
    for (const g of b.s.giocatori) {
      const v = JSON.stringify(vistaDi(b.s, g.id, b.ora));
      for (const t of Object.keys(b.s.token)) expect(v).not.toContain(t);
    }
  });
});

describe("CA-39 messaggi non ammessi", () => {
  it("malformati, sconosciuti o di estranei: ignorati senza risposta", () => {
    const b = new Banco().partita();
    const prima = b.s;
    const guasti = [
      null, undefined, 7, "ciao", [], {}, { tipo: "boh" }, { tipo: "scegli", squadra: 9 }, { tipo: "scegli", squadra: "0" },
      { tipo: "consegna", testi: "x" }, { tipo: "consegna", testi: [{}] }, { tipo: "consegna", testi: Array(11).fill("x") },
      { tipo: "segna", turno: 1 }, { tipo: "segna", turno: 1, bigliettino: "b1", mossa: 0, esito: "vinto" },
      { tipo: "unisciti", nome: "Zoe" }, { tipo: "unisciti", protocollo: 1, nome: "  " }, { tipo: "toString" },
      { tipo: "avviaPartita", ancheSenza: true }, { tipo: "rimuovi", giocatore: "g2" }, { tipo: "rivincita" }, { tipo: "salta", turno: 1 },
    ];
    for (const g of guasti) {
      expect(b.manda("c1", g), JSON.stringify(g)).toEqual([]);
      expect(b.s).toBe(prima);
    }
    expect(b.manda("estraneo", { tipo: "inizia", turno: 1 })).toEqual([]);
    expect(b.manda("__proto__", { tipo: "ritira" })).toEqual([]);
  });
  it("solo il suggeritore comanda il turno", () => {
    const b = new Banco().partita();
    b.ora += 600;
    const altri = [HOST, "c1", "c2", "c3"].filter((c) => c !== b.sugg);
    for (const c of altri) expect(b.manda(c, { tipo: "inizia", turno: b.p.turno })).toEqual([]);
    b.inizia();
    b.ora += 600;
    for (const c of altri) expect(b.manda(c, { ...b.mano(), esito: "indovinato" })).toEqual([]);
  });
});

describe("CA-40 duplicati e ritardi", () => {
  it("lo stesso 'segna' ripetuto conta una volta", () => {
    const b = new Banco().partita().inizia();
    b.ora += 600;
    const m = { ...b.mano(), esito: "indovinato" };
    b.manda(b.sugg, m);
    b.ora += 5_000;
    expect(b.manda(b.sugg, m)).toEqual([]);
    expect(b.p.fase).toMatchObject({ giocate: [{ esito: "indovinato" }] });
  });
  it("una conferma ripetuta non conferma il turno dopo; un 'inizia' vecchio non avvia", () => {
    const b = new Banco().partita().inizia();
    const chi = b.sugg;
    b.ora += 46_000;
    b.manda(chi, { ...b.mano(), esito: "indovinato" });
    b.ora += 1_100;
    b.manda(chi, { tipo: "conferma", turno: 1 });
    expect(b.p.turno).toBe(2);
    b.ora += 5_000;
    for (const tipo of ["conferma", "inizia"]) for (const c of [chi, b.sugg]) expect(b.manda(c, { tipo, turno: 1 })).toEqual([]);
  });
  it("i numeri di turno non ripartono con la rivincita", () => {
    const b = new Banco({ manche: ["mimo"], aTesta: 1 }).scrittura();
    for (const [i, c] of [HOST, "c1", "c2", "c3"].entries()) b.manda(c, { tipo: "consegna", testi: [`t${i}`] });
    b.ordina({ tipo: "avviaPartita", ancheSenza: false });
    b.inizia();
    while (b.p.fase.tipo === "turno") {
      b.ora += 600;
      b.manda(b.sugg, { ...b.mano(), esito: "indovinato" });
    }
    b.ora += 1_100;
    b.manda(b.sugg, { tipo: "conferma", turno: 1 });
    expect(b.p.fase.tipo).toBe("fine");
    // CA-37
    const { giocatori, opzioni, codice } = b.s;
    b.ordina({ tipo: "rivincita" });
    expect(b.s).toMatchObject({ giocatori, opzioni, codice, fase: "scrittura", consegne: {}, partita: null });
    b.consegnaTutti().ordina({ tipo: "avviaPartita", ancheSenza: false });
    expect(b.p.turno).toBe(2);
  });
});

describe("CA-42 CA-43 cadute e rientri", () => {
  it("cade il suggeritore: pausa; rientra con il token e riprende lui", () => {
    const b = new Banco().partita();
    b.ordina({ tipo: "salta", turno: 1 }); // da Ada (host) a Bea
    b.inizia();
    expect(b.sugg).toBe("c1");
    const token = b.tokenDi("c1");
    const inMano = b.mano().bigliettino;
    b.ora += 5_000;
    b.cade("c1");
    expect(b.p.fase).toMatchObject({ tipo: "pausa", residuo: 40_000 });
    b.ora += 100_000;
    const uscita = b.entra("c7", "?", token);
    expect(uscita[0]).toEqual({ tipo: "benvenuto", token });
    expect(b.p.fase.tipo).toBe("pausa");
    b.manda("c7", { tipo: "riprendi", turno: b.p.turno });
    expect(b.mano().bigliettino).toBe(inMano);
  });
  it("l'host può terminare il turno di chi è caduto", () => {
    const b = new Banco().partita();
    b.ordina({ tipo: "salta", turno: 1 });
    b.inizia();
    b.ora += 600;
    b.manda("c1", { ...b.mano(), esito: "indovinato" });
    b.cade("c1");
    b.ordina({ tipo: "termina", turno: 1 });
    expect(b.p.turno).toBe(2); // turno sbagliato: ignorato
    b.ordina({ tipo: "termina", turno: 2 });
    expect(b.p).toMatchObject({ turno: 3, squadraDiTurno: 1, fase: { tipo: "pronti" } });
    expect(b.p.punti[0]).toEqual([1, 0]);
  });
  it("cade un altro: la partita continua", () => {
    const b = new Banco().partita().inizia();
    b.cade("c3");
    expect(b.p.fase.tipo).toBe("turno");
    expect(vistaDi(b.s, "g1", b.ora).giocatori.find((g) => g.nome === "Dina")?.connesso).toBe(false);
  });
  it("lo stesso token altrove ferma la connessione vecchia (D23)", () => {
    const b = new Banco().partita();
    const token = b.tokenDi("c2");
    b.entra("c8", "?", token);
    expect(b.ultima.scollega).toEqual(["c2"]);
    expect(b.ultima.uscita[0]).toEqual({ a: "c2", messaggio: { tipo: "chiusa", motivo: "altrove" } });
    b.cade("c2"); // l'evento tardivo della vecchia connessione non tocca la nuova
    expect(b.s.connessioni.c8).toBe("g3");
  });
  it("il token dell'host non serve a entrare dalla rete", () => {
    const b = new Banco().partita();
    expect(b.entra("c9", "Finto", b.tokenDi(HOST))).toEqual([{ tipo: "errore", motivo: "non-in-stanza" }]);
  });
});

describe("CA-45 ingresso", () => {
  it("dalla scrittura in poi solo con un token", () => {
    const b = new Banco().scrittura();
    expect(b.entra("c9", "Zoe")).toEqual([{ tipo: "errore", motivo: "iniziata" }]);
    b.consegnaTutti().ordina({ tipo: "avviaPartita", ancheSenza: false });
    expect(b.entra("c9", "Zoe")).toEqual([{ tipo: "errore", motivo: "iniziata" }]);
  });
  it("versione diversa dell'app", () => {
    const b = new Banco();
    expect(b.manda("c1", { tipo: "unisciti", protocollo: 99, nome: "Zoe" })).toEqual([{ tipo: "errore", motivo: "versione" }]);
  });
});
