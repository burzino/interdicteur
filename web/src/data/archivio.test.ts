import { describe, expect, it } from "vitest";
import { casualeDaSeme } from "../gioco/casuale";
import { configurazioneDefault } from "../gioco/configurazione";
import type { Sessione } from "../gioco/modelli";
import { creaMotore } from "../gioco/partita";
import { ASPETTO_DEFAULT, CHIAVI, creaArchivio, storageInMemoria } from "./archivio";
import { CARTE, ID_CATEGORIE } from "./carte";

function prepara() {
  let ora = 5_000;
  const storage = storageInMemoria();
  const archivio = creaArchivio(storage);
  const motore = creaMotore({ orologio: () => ora, casuale: casualeDaSeme(3), carte: CARTE });
  const nuova = motore.nuova(configurazioneDefault(ID_CATEGORIE), []);
  const passo = (ms: number, f: (s: Sessione) => Sessione, s: Sessione) => {
    ora += ms;
    return f(s);
  };
  const turno = passo(3000, motore.aggiorna, passo(500, motore.inizia, nuova));
  const conCarta = passo(500, (s) => motore.segna(s, "indovinata"), turno);
  return { storage, archivio, motore, nuova, turno: conCarta, ora: () => ora, avanza: (ms: number) => (ora += ms) };
}

describe("CA-04 configurazione", () => {
  it("si rilegge quella salvata", () => {
    const { archivio } = prepara();
    const c = { ...archivio.leggiConfigurazione(), squadre: ["Lupi", "Orsi", "Volpi"], durata: 90, passa: null, categorie: ["cibo"] } as const;
    archivio.salvaConfigurazione(c);
    expect(archivio.leggiConfigurazione()).toEqual(c);
  });
  it("valori non ammessi -> predefinita (CA-02)", () => {
    const { archivio, storage } = prepara();
    const base = configurazioneDefault(ID_CATEGORIE);
    for (const guasto of [{ durata: 45 }, { giri: 11 }, { passa: 2 }, { squadre: ["A"] }, { categorie: [] }, { categorie: ["x"] }]) {
      storage.setItem(CHIAVI.configurazione, JSON.stringify({ ...base, giri: 9, ...guasto }));
      expect(archivio.leggiConfigurazione()).toEqual(base);
    }
  });
});

describe("CA-12 ripresa", () => {
  it("un turno in corso si rilegge in pausa, con carta, esiti e residuo", () => {
    const { archivio, turno, ora, avanza } = prepara();
    avanza(10_000);
    archivio.salvaPartita(turno.partita, ora());
    const f = turno.partita.fase;
    if (f.tipo !== "turno") throw new Error();
    expect(archivio.leggiPartita()?.fase).toEqual({ tipo: "pausa", carta: f.carta, giocate: f.giocate, residuo: 49_500 });
  });
  it("riepilogo e carte viste sopravvivono", () => {
    const { archivio, turno, ora, avanza, motore } = prepara();
    avanza(60_000);
    const s = motore.aggiorna(turno);
    archivio.salvaPartita(s.partita, ora());
    archivio.salvaUsate(s.usate);
    expect(archivio.leggiPartita()).toEqual({ ...s.partita, fase: { ...s.partita.fase, da: 0 } });
    expect(archivio.leggiUsate()).toEqual(s.usate);
  });
});

describe("CA-13 salvataggi guasti", () => {
  it("si scartano senza errori", () => {
    const { archivio, storage, turno, ora } = prepara();
    archivio.salvaPartita(turno.partita, ora());
    const buono = JSON.parse(storage.getItem(CHIAVI.partita)!);
    expect(archivio.leggiPartita()).not.toBeNull();
    const guasti = [
      "", "{", "null", "[]", "42", "{}",
      ...[
        { formato: 99 }, { versioneCarte: 99 }, { punteggi: [0] }, { punteggi: ["0", 0] }, { giro: 0 }, { giro: 5 },
        { posizione: 2 }, { spareggi: [[null, null]] }, { fase: { tipo: "boh" } }, { config: null },
        { fase: { ...buono.fase, carta: "inventata-1" } }, { fase: { ...buono.fase, residuo: 90_000 } },
        { fase: { ...buono.fase, residuo: null } }, { fase: { ...buono.fase, giocate: [{ id: "cibo-001", esito: "x" }] } },
      ].map((g) => JSON.stringify({ ...buono, ...g })),
    ];
    for (const g of guasti) {
      storage.setItem(CHIAVI.partita, g);
      expect(archivio.leggiPartita(), g).toBeNull();
    }
  });
  it("mazzo e aspetto guasti -> predefiniti; id sconosciuti scartati", () => {
    const { archivio, storage } = prepara();
    storage.setItem(CHIAVI.mazzo, '["cibo-001","vecchia-9"]');
    expect(archivio.leggiUsate()).toEqual(["cibo-001"]);
    storage.setItem(CHIAVI.mazzo, "{");
    expect(archivio.leggiUsate()).toEqual([]);
    storage.setItem(CHIAVI.aspetto, '{"tema":"VERDE","suoni":false}');
    expect(archivio.leggiAspetto()).toEqual({ ...ASPETTO_DEFAULT, suoni: false });
  });
  it("uno storage che lancia errori non ferma il gioco", () => {
    const rotto = () => {
      throw new Error("negato");
    };
    const { turno, ora } = prepara();
    const a = creaArchivio({ getItem: rotto, setItem: rotto, removeItem: rotto });
    expect(a.leggiPartita()).toBeNull();
    expect(() => a.salvaPartita(turno.partita, ora())).not.toThrow();
  });
});
