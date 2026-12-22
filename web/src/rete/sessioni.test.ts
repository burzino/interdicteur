// Host e ospiti veri, collegati da una rete finta: cadute, silenzi, ricaricamenti.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OPZIONI_DEFAULT } from "../bigliettini/modelli";
import { storageInMemoria, type ArchivioStorage } from "../data/archivio";
import { casualeDaSeme } from "../gioco/casuale";
import { CHIAVI_STANZA, creaArchivioStanza } from "./archivio";
import type { MessaggioGuest, Vista } from "./contratto";
import { ReteFinta } from "./finta";
import { Host } from "./host";
import { Ospite } from "./ospite";
import type { Ascolto, StatoCollegamento, Telefono } from "./telefono";

let rete: ReteFinta;
beforeEach(() => {
  vi.useFakeTimers();
  rete = new ReteFinta();
});
afterEach(() => void vi.useRealTimers());

const passa = (ms: number) => vi.advanceTimersByTimeAsync(ms);
let seme = 1;

/** Un telefono con il proprio storage. `ricarica` butta la pagina e riparte dal salvataggio. */
class Tel {
  vista: Vista | null = null;
  stato: StatoCollegamento | null = null;
  tempo = { turno: 0, residuoMs: 0 };
  fallito: string | null = null;
  chiusa: string | null = null;
  telefono: Telefono = null as never;
  constructor(readonly nome: string, readonly storage: ArchivioStorage = storageInMemoria()) {}

  get archivio() {
    return creaArchivioStanza(this.storage);
  }
  get #ascolto(): Ascolto {
    return {
      collegamento: (s) => (this.stato = s),
      vista: (v) => (this.vista = v),
      tempo: (turno, residuoMs) => (this.tempo = { turno, residuoMs }),
      consegnaRifiutata: () => undefined,
      fallito: (e) => (this.fallito = e),
      chiusa: (m) => (this.chiusa = m),
    };
  }
  host() {
    const h = new Host({ rete, orologio: Date.now, casuale: casualeDaSeme(seme++), archivio: this.archivio }, this.#ascolto);
    this.telefono = h;
    return h;
  }
  ospite() {
    const o = new Ospite({ rete, orologio: Date.now, archivio: this.archivio }, this.#ascolto);
    this.telefono = o;
    return o;
  }
  invia(m: MessaggioGuest) {
    this.telefono.invia(m);
  }
}

async function partita4() {
  const ada = new Tel("Ada");
  const h = ada.host();
  await h.crea("Ada", { ...OPZIONI_DEFAULT, aTesta: 1, passa: null });
  const codice = ada.vista!.codice;
  const altri = ["Bea", "Ciro", "Dina"].map((n) => new Tel(n));
  for (const t of altri) await t.ospite().unisciti(codice, t.nome);
  await passa(0);
  const tutti = [ada, ...altri];
  tutti.forEach((t, i) => t.invia({ tipo: "scegli", squadra: i % 2 })); // Ada e Ciro, Bea e Dina
  await passa(0);
  h.comanda({ tipo: "avviaScrittura" });
  await passa(0);
  tutti.forEach((t) => t.invia({ tipo: "consegna", testi: [`segreto di ${t.nome}`] }));
  await passa(0);
  h.comanda({ tipo: "avviaPartita", ancheSenza: false });
  await passa(600);
  return { ada, h, bea: altri[0], ciro: altri[1], dina: altri[2], tutti, codice };
}
/** Turno di Ada passato: ora suggerisce Bea, un'ospite. */
async function turnoDiBea() {
  const x = await partita4();
  x.ada.invia({ tipo: "inizia", turno: 1 });
  await passa(46_000);
  await passa(1_100);
  x.ada.invia({ tipo: "conferma", turno: 1 });
  await passa(600);
  x.bea.invia({ tipo: "inizia", turno: 2 });
  await passa(0);
  expect(x.bea.vista?.partita?.mano).not.toBeNull();
  return x;
}
const filoDi = (t: Tel) => rete.fili.filter((f) => f.vivo)[["Bea", "Ciro", "Dina"].indexOf(t.nome)].id;

describe("CA-41 tempo", () => {
  it("dalla rete passa solo il residuo, che scende; allo scadere decide l'host", async () => {
    const { dina, bea } = await turnoDiBea();
    await passa(10_000);
    expect(dina.tempo.residuoMs).toBeGreaterThan(34_000);
    expect(dina.tempo.residuoMs).toBeLessThanOrEqual(36_000); // fino a un battito di ritardo
    await passa(35_500);
    expect(bea.vista?.partita?.fase).toBe("riepilogo");
    expect(dina.vista?.partita?.riepilogo).toBeNull();
    // un istante assoluto sarebbe nell'ordine di Date.now()
    for (const { messaggio } of rete.traccia) {
      for (const n of JSON.stringify(messaggio).match(/\d{6,}/g) ?? []) expect(Number(n)).toBeLessThan(1e9);
    }
  });
});

describe("CA-42 suggeritore", () => {
  it("ricarica la pagina: pausa, poi rientra da solo e riprende dallo stesso punto", async () => {
    const { bea, dina } = await turnoDiBea();
    const testo = bea.vista!.partita!.mano!.testo;
    await passa(5_000);
    bea.telefono.sospendi();
    bea.telefono.ferma();
    await passa(100);
    expect(dina.vista?.partita?.fase).toBe("pausa");
    expect(dina.vista?.giocatori.find((g) => g.nome === "Bea")?.connesso).toBe(false);
    await passa(30_000);
    const nuova = new Tel("Bea", bea.storage);
    void nuova.ospite().riprendi(nuova.archivio.leggiOspite()!, "Bea");
    await passa(100);
    expect([nuova.stato, nuova.vista?.partita?.fase]).toEqual(["attivo", "pausa"]);
    expect(nuova.vista?.partita?.residuoMs).toBeGreaterThan(39_000);
    nuova.invia({ tipo: "riprendi", turno: 2 });
    await passa(0);
    expect(nuova.vista?.partita?.mano?.testo).toBe(testo);
  });
  it("sparisce senza chiudere: l'host se ne accorge dal silenzio", async () => {
    const { bea, dina } = await turnoDiBea();
    rete.ammutolisci(filoDi(bea));
    await passa(5_000);
    expect(dina.vista?.partita?.fase).toBe("turno");
    await passa(5_500);
    expect(dina.vista?.partita?.fase).toBe("pausa");
    // anche Bea si accorge del silenzio e rientra da sola
    await passa(5_000);
    expect(bea.stato).toBe("attivo");
    expect(dina.vista?.giocatori.every((g) => g.connesso)).toBe(true);
  });
});

it("CA-43 cade un altro giocatore: la partita continua e lui rientra da solo", async () => {
  const { ciro, dina } = await turnoDiBea();
  rete.taglia(filoDi(ciro));
  await passa(100);
  expect(ciro.stato).toBe("attesa-host");
  expect(dina.vista?.partita?.fase).toBe("turno");
  await passa(3_000);
  expect(ciro.stato).toBe("attivo");
  expect(ciro.vista?.partita?.turno).toBe(2);
});

describe("CA-44 host", () => {
  it("si riapre con lo stesso codice, anche se risulta occupato; tutti rientrano e il turno è in pausa", async () => {
    const { ada, h, bea, ciro, dina, codice } = await turnoDiBea();
    await passa(5_000);
    const testo = bea.vista!.partita!.mano!.testo;
    // la pagina muore di colpo: nessun addio, il broker crede ancora viva la vecchia
    const copia = storageInMemoria();
    for (const k of Object.values(CHIAVI_STANZA)) {
      const v = ada.storage.getItem(k);
      if (v !== null) copia.setItem(k, v);
    }
    for (const id of [bea, ciro, dina].map(filoDi)) rete.ammutolisci(id);
    const nuova = new Tel("Ada", copia);
    const h2 = nuova.host();
    void h2.riprendi();
    await passa(4_000);
    expect(nuova.stato).toBe("riapertura"); // codice ancora occupato
    h.ferma();
    await passa(12_000);
    expect([nuova.stato, nuova.vista?.codice]).toEqual(["attivo", codice]);
    for (const t of [bea, ciro, dina]) {
      expect([t.nome, t.stato, t.vista?.partita?.fase]).toEqual([t.nome, "attivo", "pausa"]);
    }
    expect(nuova.vista?.giocatori.every((g) => g.connesso)).toBe(true);
    bea.invia({ tipo: "riprendi", turno: 2 });
    await passa(0);
    expect(bea.vista?.partita?.mano?.testo).toBe(testo);
    expect(bea.vista?.partita?.residuoMs).toBeGreaterThan(38_000);
  });
  it("con l'host assente gli ospiti aspettano senza arrendersi", async () => {
    const { h, bea } = await turnoDiBea();
    h.ferma();
    await passa(600_000);
    expect([bea.stato, bea.chiusa, bea.fallito]).toEqual(["attesa-host", null, null]);
  });
  it("se il telefono dell'host resta sospeso a lungo, al risveglio non scollega tutti", async () => {
    const { ada, tutti } = await turnoDiBea();
    vi.setSystemTime(Date.now() + 60_000); // timer fermi, orologio avanti
    await passa(1_500);
    expect(ada.vista?.giocatori.every((g) => g.connesso)).toBe(true);
    expect(tutti.every((t) => t.stato === "attivo")).toBe(true);
  });
  it("host in secondo piano: turno in pausa (D14)", async () => {
    const { h, dina } = await turnoDiBea();
    h.sospendi();
    await passa(0);
    expect(dina.vista?.partita?.fase).toBe("pausa");
  });
});

describe("CA-45 errori d'ingresso", () => {
  it.each(["broker", "collegamento", "codice-inesistente"] as const)("%s", async (guasto) => {
    rete.guasto = guasto;
    const t = new Tel("Zoe");
    await t.ospite().unisciti("ABC234", "Zoe");
    expect(t.fallito).toBe(guasto);
    await passa(60_000);
    expect(rete.fili).toHaveLength(0); // nessun nuovo tentativo
  });
  it("partita iniziata e nome doppio", async () => {
    const ada = new Tel("Ada");
    await ada.host().crea("Ada", OPZIONI_DEFAULT);
    const zoe = new Tel("ada");
    await zoe.ospite().unisciti(ada.vista!.codice, "ada");
    await passa(0);
    expect(zoe.fallito).toBe("nome-doppio");
    const { codice } = await partita4();
    const tardi = new Tel("Zoe");
    await tardi.ospite().unisciti(codice, "Zoe");
    await passa(0);
    expect(tardi.fallito).toBe("iniziata");
  });
  it("un token di una stanza passata non impedisce di entrare come nuovi", async () => {
    const ada = new Tel("Ada");
    await ada.host().crea("Ada", OPZIONI_DEFAULT);
    const zoe = new Tel("Zoe");
    zoe.archivio.salvaOspite({ codice: ada.vista!.codice, token: "VECCHIO" });
    await zoe.ospite().unisciti(ada.vista!.codice, "Zoe");
    await passa(0);
    expect([zoe.stato, zoe.fallito, zoe.vista?.giocatori.length]).toEqual(["attivo", null, 2]);
  });
});

describe("CA-46 chiusura e salvataggi", () => {
  it("l'host chiude: tutti avvisati, restano solo i nomi", async () => {
    const { ada, tutti } = await partita4();
    ada.archivio.salvaNome("Ada");
    ada.telefono.esci();
    await passa(1_000);
    expect(tutti.slice(1).map((t) => t.chiusa)).toEqual(["chiusa", "chiusa", "chiusa"]);
    for (const t of tutti) {
      for (const k of ["stanza", "ospite", "bozza"] as const) expect(t.storage.getItem(CHIAVI_STANZA[k])).toBeNull();
    }
    expect(ada.archivio.leggiNome()).toBe("Ada");
    await passa(60_000);
    expect(ada.storage.getItem(CHIAVI_STANZA.stanza)).toBeNull();
  });
  it("uscire in partita conserva il posto, in lobby lo libera (D19)", async () => {
    const { bea, ada } = await partita4();
    bea.telefono.esci();
    await passa(0);
    expect(bea.archivio.leggiOspite()).not.toBeNull();
    expect(ada.vista?.giocatori).toHaveLength(4);
    const altra = new Tel("Eva");
    await altra.host().crea("Eva", OPZIONI_DEFAULT);
    const zoe = new Tel("Zoe");
    await zoe.ospite().unisciti(altra.vista!.codice, "Zoe");
    await passa(0);
    zoe.telefono.esci();
    await passa(0);
    expect(zoe.archivio.leggiOspite()).toBeNull();
    expect(altra.vista?.giocatori).toHaveLength(1);
  });
  it("una stanza salvata guasta si scarta senza errori", async () => {
    const { ada } = await turnoDiBea();
    const buona = JSON.parse(ada.storage.getItem(CHIAVI_STANZA.stanza)!);
    expect(ada.archivio.leggiStanza()?.partita?.fase.tipo).toBe("pausa");
    const guasti: unknown[] = [
      null, [], {}, { ...buona, formato: 9 }, { ...buona, codice: "O0I1LL" }, { ...buona, partita: null }, { ...buona, host: "g99" },
      { ...buona, partita: { ...buona.partita, sacchetto: ["b77"] } }, { ...buona, partita: { ...buona.partita, rotazione: [5, 0] } },
      { ...buona, partita: { ...buona.partita, fase: { ...buona.partita.fase, inMano: "x" } } }, { ...buona, token: { t: "g99" } },
    ];
    for (const g of guasti) {
      ada.storage.setItem(CHIAVI_STANZA.stanza, JSON.stringify(g));
      expect(ada.archivio.leggiStanza(), JSON.stringify(g)).toBeNull();
    }
  });
});

it("CA-38 sulla rete, in una partita intera, nessun testo arriva a chi non deve", async () => {
  const { tutti, ada } = await partita4();
  const filo = new Map(tutti.slice(1).map((t) => [filoDi(t), t.nome]));
  const da = rete.traccia.length;
  for (let i = 0; i < 40 && ada.vista!.partita!.fase !== "fine"; i++) {
    const p = ada.vista!.partita!;
    const chi = tutti.find((t) => t.nome === ada.vista!.giocatori.find((g) => g.id === p.suggeritore)!.nome)!;
    chi.invia({ tipo: "inizia", turno: p.turno });
    await passa(600);
    for (let k = 0; k < 2 && chi.vista!.partita!.mano; k++) {
      const { id, mossa } = chi.vista!.partita!.mano!;
      chi.invia({ tipo: "segna", turno: p.turno, bigliettino: id, mossa, esito: "indovinato" });
      await passa(600);
    }
    if (ada.vista!.partita!.fase === "turno") await passa(46_000);
    await passa(1_100);
    chi.invia({ tipo: "conferma", turno: p.turno });
    await passa(600);
  }
  expect(ada.vista?.partita?.fase).toBe("fine");
  expect(ada.vista!.partita!.punti.flat().reduce((a, b) => a + b, 0)).toBe(12); // 4 bigliettini x 3 manche
  let conTesto = 0;
  for (const { verso, filo: f, messaggio } of rete.traccia.slice(da)) {
    if (!JSON.stringify(messaggio).includes("segreto di")) continue;
    expect(verso).toBe("ospite");
    const v = messaggio.vista as Vista;
    expect(v.giocatori.find((g) => g.id === v.io)?.nome).toBe(filo.get(f));
    expect(v.partita?.suggeritore).toBe(v.io);
    expect(["turno", "riepilogo"]).toContain(v.partita?.fase);
    conTesto++;
  }
  expect(conTesto).toBeGreaterThan(10);
});
