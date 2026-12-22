import { interoCasuale, type Casuale } from "../gioco/casuale";
import { ATTESA_CONFERMA_MS, ATTESA_TOCCO_MS, troppoPresto } from "../gioco/partita";
import type { EsitoTurno, FaseTurno, Giocata, Opzioni, PartitaBigliettini } from "./modelli";

/** Copia mescolata (Fisher-Yates). */
export function mescola<T>(v: readonly T[], casuale: Casuale): T[] {
  const m = [...v];
  for (let i = m.length - 1; i > 0; i--) {
    const j = interoCasuale(casuale, i + 1);
    [m[i], m[j]] = [m[j], m[i]];
  }
  return m;
}

export function creaPartita(
  opzioni: Opzioni,
  squadre: readonly (readonly string[])[],
  testi: readonly string[],
  casuale: Casuale,
  ora: number,
  turno = 1,
): PartitaBigliettini {
  if (testi.length === 0) throw new Error("Nessun bigliettino");
  // id assegnati dopo aver mescolato: non dicono chi ha scritto cosa
  const bigliettini = mescola(testi, casuale).map((testo, i) => ({ id: `b${i + 1}`, testo }));
  return {
    opzioni,
    squadre,
    bigliettini,
    sacchetto: bigliettini.map((b) => b.id),
    manche: 0,
    punti: opzioni.manche.map(() => squadre.map(() => 0)),
    squadraDiTurno: 0,
    rotazione: squadre.map(() => 0),
    turno,
    fase: { tipo: "pronti", da: ora },
  };
}

export function suggeritore(p: PartitaBigliettini): string {
  const squadra = p.squadre[p.squadraDiTurno];
  return squadra[p.rotazione[p.squadraDiTurno] % squadra.length];
}

function giocateDi(f: FaseTurno): readonly Giocata[] {
  return f.tipo === "pronti" || f.tipo === "fine" ? [] : f.giocate;
}

const indovinati = (giocate: readonly Giocata[]) =>
  new Set(giocate.filter((g) => g.esito === "indovinato").map((g) => g.id));

/** Bigliettini ancora da indovinare nella manche, contando anche il turno in corso. */
export function rimasti(p: PartitaBigliettini): number {
  const presi = indovinati(giocateDi(p.fase));
  return p.sacchetto.filter((id) => !presi.has(id)).length;
}

export function passaRimasti(p: PartitaBigliettini): number {
  const { passa } = p.opzioni;
  if (passa === null) return Infinity;
  return Math.max(0, passa - giocateDi(p.fase).filter((g) => g.esito === "passato").length);
}

/** Punti di un turno. Un bigliettino vale +1 una volta sola, anche se ripescato (D16). */
export function puntiDi(giocate: readonly Giocata[], penalita: boolean): number {
  const errori = giocate.filter((g) => g.esito === "errore").length;
  return indovinati(giocate).size - (penalita ? errori : 0);
}

/** Prossimo bigliettino, o `null` se sono stati tutti indovinati (CA-33). */
function pesca(p: PartitaBigliettini, giocate: readonly Giocata[], casuale: Casuale): string | null {
  const presi = indovinati(giocate);
  const daIndovinare = p.sacchetto.filter((id) => !presi.has(id));
  if (daIndovinare.length === 0) return null;
  const visti = new Set(giocate.map((g) => g.id));
  let libere = daIndovinare.filter((id) => !visti.has(id));
  if (libere.length === 0) {
    // restano solo passati ed errati: si ripescano, se si puo' non subito lo stesso
    const altri = daIndovinare.filter((id) => id !== giocate.at(-1)?.id);
    libere = altri.length > 0 ? altri : daIndovinare;
  }
  return libere[interoCasuale(casuale, libere.length)];
}

const conFase = (p: PartitaBigliettini, fase: FaseTurno): PartitaBigliettini => ({ ...p, fase });

// Ogni azione non ammessa restituisce la stessa partita, identica per riferimento.

export function inizia(p: PartitaBigliettini, ora: number, casuale: Casuale): PartitaBigliettini {
  if (p.fase.tipo !== "pronti" || troppoPresto(p.fase.da, ora, ATTESA_TOCCO_MS)) return p;
  const inMano = pesca(p, [], casuale);
  if (inMano === null) return p;
  return conFase(p, { tipo: "turno", inMano, da: ora, fine: ora + p.opzioni.durata * 1000, giocate: [] });
}

/** Chiude il turno se il tempo e' finito (CA-34). */
export function aggiorna(p: PartitaBigliettini, ora: number): PartitaBigliettini {
  const f = p.fase;
  if (f.tipo !== "turno" || ora < f.fine) return p;
  return conFase(p, { tipo: "riepilogo", da: ora, giocate: f.giocate, scaduto: f.inMano });
}

/** `bigliettino` e `mossa` dicono a quale carta si riferisce il tocco: se e' cambiata non conta (CA-40). */
export function segna(
  p0: PartitaBigliettini,
  azione: { bigliettino: string; mossa: number; esito: EsitoTurno },
  ora: number,
  casuale: Casuale,
): PartitaBigliettini {
  const p = aggiorna(p0, ora);
  const f = p.fase;
  if (f.tipo !== "turno" || f.inMano !== azione.bigliettino || f.giocate.length !== azione.mossa) return p;
  if (troppoPresto(f.da, ora, ATTESA_TOCCO_MS)) return p;
  if (azione.esito === "passato" && passaRimasti(p) === 0) return p;
  const giocate = [...f.giocate, { id: f.inMano, esito: azione.esito }];
  const inMano = pesca(p, giocate, casuale);
  if (inMano === null) return conFase(p, { tipo: "riepilogo", da: ora, giocate, scaduto: null });
  return conFase(p, { ...f, inMano, da: ora, giocate });
}

export function pausa(p0: PartitaBigliettini, ora: number): PartitaBigliettini {
  const p = aggiorna(p0, ora);
  const f = p.fase;
  if (f.tipo !== "turno") return p;
  return conFase(p, { tipo: "pausa", inMano: f.inMano, giocate: f.giocate, residuo: Math.max(1, f.fine - ora) });
}

export function riprendi(p: PartitaBigliettini, ora: number): PartitaBigliettini {
  const f = p.fase;
  if (f.tipo !== "pausa") return p;
  return conFase(p, { tipo: "turno", inMano: f.inMano, giocate: f.giocate, da: ora, fine: ora + f.residuo });
}

export function correggi(p: PartitaBigliettini, indice: number, esito: EsitoTurno): PartitaBigliettini {
  const f = p.fase;
  const riga = f.tipo === "riepilogo" ? f.giocate[indice] : undefined;
  if (f.tipo !== "riepilogo" || riga === undefined || riga.esito === esito) return p;
  const giocate = f.giocate.map((g, i): Giocata => {
    if (i === indice) return { ...g, esito };
    // lo stesso bigliettino non puo' essere indovinato due volte (D16)
    return esito === "indovinato" && g.id === riga.id && g.esito === "indovinato" ? { ...g, esito: "passato" } : g;
  });
  return conFase(p, { ...f, giocate });
}

/** Assegna i punti, svuota il sacchetto e decide chi viene dopo (CA-35). */
function chiudiTurno(p: PartitaBigliettini, ora: number): PartitaBigliettini {
  const giocate = giocateDi(p.fase);
  const presi = indovinati(giocate);
  const squadra = p.squadraDiTurno;
  const nuoviPunti = puntiDi(giocate, p.opzioni.penalita);
  const resto = p.sacchetto.filter((id) => !presi.has(id));
  const mancheFinita = resto.length === 0;
  const ultima = p.manche === p.opzioni.manche.length - 1;
  return {
    ...p,
    punti: p.punti.map((m, i) => (i === p.manche ? m.map((x, s) => (s === squadra ? x + nuoviPunti : x)) : m)),
    rotazione: avanza(p),
    squadraDiTurno: (squadra + 1) % p.squadre.length,
    turno: p.turno + 1,
    manche: mancheFinita && !ultima ? p.manche + 1 : p.manche,
    sacchetto: mancheFinita && !ultima ? p.bigliettini.map((b) => b.id) : resto,
    fase: mancheFinita && ultima ? { tipo: "fine" } : { tipo: "pronti", da: ora },
  };
}

/** La squadra di turno passa al suggeritore successivo. */
function avanza(p: PartitaBigliettini): number[] {
  return p.rotazione.map((r, s) => (s === p.squadraDiTurno ? (r + 1) % p.squadre[s].length : r));
}

export function conferma(p: PartitaBigliettini, ora: number): PartitaBigliettini {
  if (p.fase.tipo !== "riepilogo" || troppoPresto(p.fase.da, ora, ATTESA_CONFERMA_MS)) return p;
  return chiudiTurno(p, ora);
}

/** Host: chiude un turno in pausa o in riepilogo con gli esiti gia' segnati (D15). */
export function termina(p: PartitaBigliettini, ora: number): PartitaBigliettini {
  return p.fase.tipo === "pausa" || p.fase.tipo === "riepilogo" ? chiudiTurno(p, ora) : p;
}

/** Host: prima del turno, tocca al compagno successivo (D15). */
export function salta(p: PartitaBigliettini, ora: number): PartitaBigliettini {
  if (p.fase.tipo !== "pronti") return p;
  return { ...p, rotazione: avanza(p), turno: p.turno + 1, fase: { tipo: "pronti", da: ora } };
}

export function residuoMs(p: PartitaBigliettini, ora: number): number {
  if (p.fase.tipo === "pausa") return p.fase.residuo;
  return p.fase.tipo === "turno" ? Math.max(0, p.fase.fine - ora) : 0;
}

export function totali(punti: readonly (readonly number[])[]): number[] {
  return punti[0].map((_, s) => punti.reduce((somma, m) => somma + m[s], 0));
}

export interface RigaFinale {
  readonly squadra: number;
  readonly posizione: number;
  readonly punti: number;
}

/** Classifica finale: a pari punti la posizione e' condivisa, anche la prima (CA-36). */
export function classificaFinale(punti: readonly (readonly number[])[]): RigaFinale[] {
  const tot = totali(punti);
  return tot
    .map((p, squadra) => ({ squadra, punti: p, posizione: 1 + tot.filter((x) => x > p).length }))
    .sort((a, b) => a.posizione - b.posizione || a.squadra - b.squadra);
}
