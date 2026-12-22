import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { creaArchivio, storageInMemoria, type ArchivioStorage } from "../data/archivio";
import { casualeDaSeme } from "../gioco/casuale";
import { StatoApp } from "./stato.svelte";

function crea(storage: ArchivioStorage = storageInMemoria()) {
  const effetti = { sblocca: vi.fn(), avviso: vi.fn(), scaduto: vi.fn() };
  const stato = new StatoApp({ archivio: creaArchivio(storage), orologio: Date.now, casuale: casualeDaSeme(5), effetti });
  return { stato, effetti, storage };
}

function inTurno(storage?: ArchivioStorage) {
  const x = crea(storage);
  x.stato.nuovaPartita({ ...x.stato.config, durata: 30, giri: 1 });
  vi.advanceTimersByTime(500);
  x.stato.inizia();
  vi.advanceTimersByTime(3000);
  expect(x.stato.partita?.fase.tipo).toBe("turno");
  return x;
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("CA-22 avvisi", () => {
  it("uno per ciascuno degli ultimi 5 secondi, poi la scadenza", () => {
    const { stato, effetti } = inTurno();
    expect(effetti.sblocca).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(24_900);
    expect(effetti.avviso).not.toHaveBeenCalled();
    vi.advanceTimersByTime(5_000);
    expect(effetti.avviso).toHaveBeenCalledTimes(5);
    vi.advanceTimersByTime(200);
    expect(effetti.avviso).toHaveBeenCalledTimes(5);
    expect(effetti.scaduto).toHaveBeenCalledExactlyOnceWith(true, true);
    expect(stato.partita?.fase.tipo).toBe("riepilogo");
    expect(vi.getTimerCount()).toBe(0);
  });
  it("passa agli effetti le preferenze", () => {
    const { stato, effetti } = inTurno();
    stato.cambiaAspetto({ suoni: false });
    vi.advanceTimersByTime(30_000);
    expect(effetti.scaduto).toHaveBeenCalledWith(false, true);
  });
});

it("CA-11 in pausa il tempo e il timer sono fermi", () => {
  const { stato } = inTurno();
  vi.advanceTimersByTime(10_000);
  stato.pausa();
  expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersByTime(600_000);
  expect(stato.secondiRimasti).toBe(20);
  stato.riprendi();
  vi.advanceTimersByTime(5_000);
  expect(stato.secondiRimasti).toBe(15);
});

it("CA-12 dopo un arresto senza preavviso si riprende in pausa, con al massimo un secondo di scarto", () => {
  const storage = storageInMemoria();
  const { stato } = inTurno(storage);
  vi.advanceTimersByTime(12_700);
  const fase = stato.partita?.fase;
  const { stato: ricaricato } = crea(storage);
  const f = ricaricato.partita?.fase;
  if (f?.tipo !== "pausa" || fase?.tipo !== "turno") throw new Error("fase inattesa");
  expect(f.carta).toBe(fase.carta);
  expect(f.residuo).toBeGreaterThanOrEqual(17_300);
  expect(f.residuo).toBeLessThanOrEqual(18_300);
  expect(ricaricato.usate).toEqual(stato.usate);
  expect(ricaricato.inCorso).toBe(true);
});

describe("CA-24 uscita e ripresa", () => {
  it("chiedere di uscire mette in pausa, senza cancellare la partita", () => {
    const { stato } = inTurno();
    stato.richiediUscita();
    expect(stato.chiediUscita).toBe(true);
    expect(stato.partita?.fase.tipo).toBe("pausa");
    expect(stato.inCorso).toBe(true);
  });
  it("una partita finita non si riprende", () => {
    const { stato, storage } = inTurno();
    vi.advanceTimersByTime(1_000);
    stato.segna("indovinata");
    vi.advanceTimersByTime(31_000);
    stato.conferma();
    vi.advanceTimersByTime(500);
    stato.inizia();
    vi.advanceTimersByTime(35_000);
    stato.conferma();
    expect(stato.partita?.fase.tipo).toBe("fine");
    expect(stato.inCorso).toBe(false);
    expect(crea(storage).stato.inCorso).toBe(false);
  });
});

it("CA-04 una nuova partita ricorda la configurazione", () => {
  const { storage } = inTurno();
  expect(crea(storage).stato.config).toMatchObject({ durata: 30, giri: 1 });
});
