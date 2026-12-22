import { casualeDaSeme } from "./casuale";
import { configurazioneDefault } from "./configurazione";
import type { Carta, Configurazione, Esito, Sessione } from "./modelli";
import { ATTESA_CONFERMA_MS, ATTESA_TOCCO_MS, creaMotore, DURATA_CONTO_MS } from "./partita";

export const CATEGORIE = ["a", "b"];

export function carteFinte(perCategoria = 50): Carta[] {
  return CATEGORIE.flatMap((categoria) =>
    Array.from({ length: perCategoria }, (_, i) => ({
      id: `${categoria}-${i}`,
      categoria,
      parola: `Parola ${categoria}${i}`,
      vietate: ["v1", "v2", "v3", "v4", "v5"],
    })),
  );
}

/** Banco di prova: orologio comandato a mano e caso con seme. */
export function banco(carte = carteFinte(), seme = 1) {
  let ora = 1_000_000;
  const orologio = () => ora;
  const avanza = (ms: number) => (ora += ms);
  const motore = creaMotore({ orologio, casuale: casualeDaSeme(seme), carte });

  const config = (extra: Partial<Configurazione> = {}): Configurazione => ({
    ...configurazioneDefault(CATEGORIE),
    ...extra,
  });
  const nuova = (extra: Partial<Configurazione> = {}, usate: readonly string[] = []) =>
    motore.nuova(config(extra), usate);
  const avviaTurno = (s: Sessione): Sessione => {
    avanza(ATTESA_TOCCO_MS);
    const conto = motore.inizia(s);
    avanza(DURATA_CONTO_MS);
    return motore.aggiorna(conto);
  };
  const gioca = (s: Sessione, ...esiti: Esito[]): Sessione =>
    esiti.reduce((x, e) => {
      avanza(ATTESA_TOCCO_MS);
      return motore.segna(x, e);
    }, s);
  const scadi = (s: Sessione): Sessione => {
    avanza(s.partita.config.durata * 1000);
    return motore.aggiorna(s);
  };
  const conferma = (s: Sessione): Sessione => {
    avanza(ATTESA_CONFERMA_MS);
    return motore.conferma(s);
  };
  /** Turno completo con gli esiti dati, confermato. */
  const turno = (s: Sessione, ...esiti: Esito[]): Sessione => conferma(scadi(gioca(avviaTurno(s), ...esiti)));
  /** Turno completo da `n` punti (anche negativi). */
  const turnoDa = (s: Sessione, n: number): Sessione =>
    turno(s, ...Array.from({ length: Math.abs(n) }, (): Esito => (n > 0 ? "indovinata" : "vietata")));

  return { motore, orologio, avanza, config, nuova, avviaTurno, gioca, scadi, conferma, turno, turnoDa };
}

/** Restringe la fase al tipo atteso, o fallisce. */
export function fase<T extends Sessione["partita"]["fase"]["tipo"]>(s: Sessione, tipo: T) {
  const f = s.partita.fase;
  if (f.tipo !== tipo) throw new Error(`Fase ${f.tipo}, attesa ${tipo}`);
  return f as Extract<Sessione["partita"]["fase"], { tipo: T }>;
}
