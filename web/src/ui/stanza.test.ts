import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { OPZIONI_DEFAULT } from "../bigliettini/modelli";
import { storageInMemoria } from "../data/archivio";
import { casualeDaSeme } from "../gioco/casuale";
import { creaArchivioStanza } from "../rete/archivio";
import { ReteFinta } from "../rete/finta";
import { StatoStanza } from "./stanza.svelte";

let rete: ReteFinta;
let seme = 1;
beforeEach(() => {
  vi.useFakeTimers();
  rete = new ReteFinta();
});
afterEach(() => void vi.useRealTimers());
const passa = (ms: number) => vi.advanceTimersByTimeAsync(ms);

function telefono(storage = storageInMemoria()) {
  const suoni = { avviso: 0, scaduto: 0 };
  const t = {
    suoni,
    storage,
    codice: "",
    s: new StatoStanza({
      rete,
      archivio: creaArchivioStanza(storage),
      orologio: Date.now,
      cronometro: Date.now,
      casuale: casualeDaSeme(seme++),
      effetti: { sblocca: () => undefined, avviso: () => void suoni.avviso++, scaduto: () => void suoni.scaduto++ },
      avvisi: () => ({ suoni: true, vibrazione: true }),
      onCodice: (c) => (t.codice = c),
    }),
  };
  return t;
}
async function partita() {
  const host = telefono();
  host.s.crea("Ada", { ...OPZIONI_DEFAULT, aTesta: 1, durata: 30 });
  await passa(0);
  const ospiti = [telefono(), telefono(), telefono()];
  for (const [i, o] of ospiti.entries()) {
    o.s.unisciti(host.codice, `Ospite ${i}`);
    await passa(0);
  }
  host.s.comanda({ tipo: "mescola" });
  host.s.comanda({ tipo: "avviaScrittura" });
  await passa(0);
  const tutti = [host, ...ospiti];
  for (const [i, t] of tutti.entries()) {
    t.s.archivio.salvaBozza({ codice: host.codice, testi: [`testo ${i}`] });
    t.s.invia({ tipo: "consegna", testi: [`testo ${i}`] });
  }
  await passa(0);
  host.s.comanda({ tipo: "avviaPartita", ancheSenza: false });
  await passa(600);
  return { host, ospiti, tutti };
}

it("D21 suoni solo sul telefono del suggeritore; il tempo scende uguale per tutti", async () => {
  const { tutti } = await partita();
  const chi = tutti.find((t) => t.s.suggerisco)!;
  chi.s.invia({ tipo: "inizia", turno: 1 });
  await passa(10_000);
  for (const t of tutti) expect(t.s.secondi).toBeGreaterThanOrEqual(20);
  for (const t of tutti) expect(t.s.secondi).toBeLessThanOrEqual(21);
  await passa(21_000);
  for (const t of tutti) expect(t.suoni).toEqual(t === chi ? { avviso: 5, scaduto: 1 } : { avviso: 0, scaduto: 0 });
});

it("CA-37 iniziata la partita la bozza si cancella", async () => {
  const { host, tutti } = await partita();
  for (const t of tutti) expect(t.s.archivio.leggiBozza(host.codice)).toEqual([]);
});

it("CA-44 il codice nell'indirizzo riporta nella stanza salvata, come host o come ospite", async () => {
  const { host, ospiti } = await partita();
  ospiti[0].s.lascia();
  host.s.lascia();
  await passa(100);
  const h = telefono(host.storage);
  const o = telefono(ospiti[0].storage);
  h.s.apri(host.codice);
  o.s.apri(host.codice);
  await passa(3_000);
  expect([h.s.sonoHost, h.s.collegamento, o.s.sonoHost, o.s.collegamento]).toEqual([true, "attivo", false, "attivo"]);
  const estraneo = telefono();
  estraneo.s.apri(host.codice);
  expect(estraneo.s.attivo).toBe(false);
});

it("CA-45 CA-46 errori e chiusura riportano all'ingresso con il motivo", async () => {
  const a = telefono();
  a.s.unisciti("ABC234", "Zoe");
  await passa(0);
  expect([a.s.collegamento, a.s.avviso]).toEqual([null, "codice-inesistente"]);
  const { host, ospiti } = await partita();
  host.s.esci();
  await passa(0);
  expect([ospiti[0].s.vista, ospiti[0].s.avviso, ospiti[0].codice]).toEqual([null, "chiusa", ""]);
});
