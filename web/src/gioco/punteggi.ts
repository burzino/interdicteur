import type { CartaGiocata, Esito, Partita } from "./modelli";

export function puntiEsito(esito: Esito, penalita: boolean): number {
  if (esito === "indovinata") return 1;
  return esito === "vietata" && penalita ? -1 : 0;
}

export function puntiTurno(giocate: readonly CartaGiocata[], penalita: boolean): number {
  return giocate.reduce((somma, g) => somma + puntiEsito(g.esito, penalita), 0);
}

/** Indici delle squadre che giocano il giro corrente: tutte, o solo quelle dello spareggio. */
export function squadreInGioco(p: Partita): number[] {
  const tutte = p.punteggi.map((_, i) => i);
  const spareggio = p.spareggi.at(-1);
  return spareggio ? tutte.filter((i) => spareggio[i] !== null) : tutte;
}

export function squadraDiTurno(p: Partita): number {
  return squadreInGioco(p)[p.posizione];
}

/** Squadre pari in testa nel giro corrente (punti normali, o dell'ultimo spareggio). */
export function inTesta(p: Partita): number[] {
  const punti = p.spareggi.at(-1) ?? p.punteggi;
  const inGioco = squadreInGioco(p);
  const massimo = Math.max(...inGioco.map((i) => punti[i] ?? -Infinity));
  return inGioco.filter((i) => punti[i] === massimo);
}

function confronta(p: Partita, a: number, b: number): number {
  if (p.punteggi[a] !== p.punteggi[b]) return p.punteggi[b] - p.punteggi[a];
  for (const s of p.spareggi) {
    const pa = s[a];
    const pb = s[b];
    if (pa === null || pb === null) break;
    if (pa !== pb) return pb - pa;
  }
  return 0;
}

export interface RigaClassifica {
  readonly squadra: number;
  readonly posizione: number;
  readonly punti: number;
  /** Punti di ogni spareggio giocato dalla squadra. */
  readonly spareggi: readonly number[];
}

/** Classifica per punti, poi per spareggi; a parita' completa la posizione e' condivisa (CA-18). */
export function classifica(p: Partita): RigaClassifica[] {
  const ordine = p.punteggi.map((_, i) => i).sort((a, b) => confronta(p, a, b) || a - b);
  let posizione = 1;
  return ordine.map((squadra, k) => {
    if (k > 0 && confronta(p, ordine[k - 1], squadra) !== 0) posizione = k + 1;
    return {
      squadra,
      posizione,
      punti: p.punteggi[squadra],
      spareggi: p.spareggi.map((s) => s[squadra]).filter((x): x is number => x !== null),
    };
  });
}
