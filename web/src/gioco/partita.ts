import type { Casuale } from "./casuale";
import { erroreConfigurazione, nomiEffettivi } from "./configurazione";
import { pesca } from "./mazzo";
import type { Carta, CartaGiocata, Configurazione, Esito, Fase, LimitePassa, Partita, Sessione } from "./modelli";
import { inTesta, puntiTurno, squadraDiTurno, squadreInGioco } from "./punteggi";

/** Conto alla rovescia prima del turno: 3-2-1. */
export const DURATA_CONTO_MS = 3000;
/** Tocchi ignorati subito dopo la comparsa di una carta o di una schermata (D11). */
export const ATTESA_TOCCO_MS = 500;
export const ATTESA_CONFERMA_MS = 1000;
/** Suono e vibrazione negli ultimi secondi del turno (CA-22). */
export const SECONDI_AVVISO = 5;

/** Istante corrente in millisecondi. */
export type Orologio = () => number;

export interface Dipendenze {
  readonly orologio: Orologio;
  readonly casuale: Casuale;
  readonly carte: readonly Carta[];
}

/** Millisecondi rimasti nella fase corrente; 0 dove il tempo non conta. */
export function residuoMs(fase: Fase, ora: number): number {
  if (fase.tipo === "pausa") return fase.residuo;
  if (fase.tipo === "turno" || fase.tipo === "conto") return Math.max(0, fase.fine - ora);
  return 0;
}

export function secondi(ms: number): number {
  return Math.ceil(ms / 1000);
}

export function passaRimasti(limite: LimitePassa, giocate: readonly CartaGiocata[]): number {
  if (limite === null) return Infinity;
  return Math.max(0, limite - giocate.filter((g) => g.esito === "passata").length);
}

/** Fase da salvare o da mostrare al ritorno: niente conto e niente tempo che scorre (CA-11, CA-12, D6). */
export function congela(p: Partita, ora: number): Partita {
  const f = p.fase;
  if (f.tipo === "conto") return { ...p, fase: { tipo: "pronti", da: ora } };
  if (f.tipo !== "turno") return p;
  // almeno 1 ms: un residuo nullo non e' un turno in pausa
  const residuo = Math.max(1, residuoMs(f, ora));
  return { ...p, fase: { tipo: "pausa", carta: f.carta, giocate: f.giocate, residuo } };
}

/** Troppo presto dopo `da`? Un orologio spostato indietro non deve bloccare i pulsanti. */
export function troppoPresto(da: number, ora: number, attesa: number): boolean {
  return ora >= da && ora - da < attesa;
}

function dopoIlTurno(p: Partita, ora: number): Partita {
  const pronti: Fase = { tipo: "pronti", da: ora };
  if (p.posizione + 1 < squadreInGioco(p).length) return { ...p, posizione: p.posizione + 1, fase: pronti };
  if (p.spareggi.length === 0 && p.giro < p.config.giri) return { ...p, giro: p.giro + 1, posizione: 0, fase: pronti };
  const prime = inTesta(p);
  if (prime.length === 1) return { ...p, fase: { tipo: "fine" } };
  const spareggio = p.punteggi.map((_, i) => (prime.includes(i) ? 0 : null));
  return { ...p, spareggi: [...p.spareggi, spareggio], posizione: 0, fase: pronti };
}

/**
 * Azioni della partita. Ogni azione restituisce una nuova sessione, oppure la stessa
 * (identica per riferimento) se in quella fase non e' ammessa.
 */
export function creaMotore({ orologio, casuale, carte }: Dipendenze) {
  const conFase = (s: Sessione, fase: Fase, usate = s.usate): Sessione => ({
    partita: { ...s.partita, fase },
    usate,
  });

  function nuova(config: Configurazione, usate: readonly string[]): Sessione {
    const errore = erroreConfigurazione(config);
    if (errore !== null) throw new Error(`Configurazione non valida: ${errore}`);
    return {
      partita: {
        config: { ...config, squadre: nomiEffettivi(config.squadre) },
        punteggi: config.squadre.map(() => 0),
        spareggi: [],
        giro: 1,
        posizione: 0,
        fase: { tipo: "pronti", da: orologio() },
      },
      usate,
    };
  }

  /** Da "pronti" al conto alla rovescia. */
  function inizia(s: Sessione): Sessione {
    const f = s.partita.fase;
    const ora = orologio();
    if (f.tipo !== "pronti" || troppoPresto(f.da, ora, ATTESA_TOCCO_MS)) return s;
    return conFase(s, { tipo: "conto", fine: ora + DURATA_CONTO_MS });
  }

  /** Fa avanzare le fasi a tempo: fine del conto e fine del turno. */
  function aggiorna(s: Sessione): Sessione {
    const f = s.partita.fase;
    const ora = orologio();
    if (f.tipo === "conto" && ora >= f.fine) {
      const { id, usate } = pesca(carte, s.partita.config.categorie, s.usate, [], casuale);
      const fine = ora + s.partita.config.durata * 1000;
      return conFase(s, { tipo: "turno", carta: id, da: ora, fine, giocate: [] }, usate);
    }
    if (f.tipo === "turno" && ora >= f.fine) {
      return conFase(s, { tipo: "riepilogo", da: ora, giocate: f.giocate, scaduta: f.carta });
    }
    return s;
  }

  function segna(s0: Sessione, esito: Esito): Sessione {
    const s = aggiorna(s0); // un tocco dopo l'istante di fine non conta (CA-09)
    const f = s.partita.fase;
    const ora = orologio();
    if (f.tipo !== "turno" || troppoPresto(f.da, ora, ATTESA_TOCCO_MS)) return s;
    if (esito === "passata" && passaRimasti(s.partita.config.passa, f.giocate) === 0) return s;
    const giocate = [...f.giocate, { id: f.carta, esito }];
    const { id, usate } = pesca(
      carte,
      s.partita.config.categorie,
      s.usate,
      giocate.map((g) => g.id),
      casuale,
    );
    return conFase(s, { ...f, carta: id, da: ora, giocate }, usate);
  }

  /** Pausa voluta o pagina in secondo piano. Il conto torna a "pronti" (D6). */
  function pausa(s0: Sessione): Sessione {
    const s = aggiorna(s0);
    const partita = congela(s.partita, orologio());
    return partita === s.partita ? s : { ...s, partita };
  }

  function riprendi(s: Sessione): Sessione {
    const f = s.partita.fase;
    if (f.tipo !== "pausa") return s;
    const ora = orologio();
    return conFase(s, { tipo: "turno", carta: f.carta, giocate: f.giocate, da: ora, fine: ora + f.residuo });
  }

  function correggi(s: Sessione, indice: number, esito: Esito): Sessione {
    const f = s.partita.fase;
    if (f.tipo !== "riepilogo" || !f.giocate[indice] || f.giocate[indice].esito === esito) return s;
    return conFase(s, { ...f, giocate: f.giocate.map((g, i) => (i === indice ? { ...g, esito } : g)) });
  }

  /** Assegna i punti del turno e passa alla squadra, al giro o allo spareggio successivo. */
  function conferma(s: Sessione): Sessione {
    const p = s.partita;
    const f = p.fase;
    const ora = orologio();
    if (f.tipo !== "riepilogo" || troppoPresto(f.da, ora, ATTESA_CONFERMA_MS)) return s;
    const squadra = squadraDiTurno(p);
    const punti = puntiTurno(f.giocate, p.config.penalita);
    const somma = (v: readonly (number | null)[]) => v.map((x, i) => (i === squadra ? (x ?? 0) + punti : x));
    const aggiornata: Partita =
      p.spareggi.length === 0
        ? { ...p, punteggi: p.punteggi.map((x, i) => (i === squadra ? x + punti : x)) }
        : { ...p, spareggi: [...p.spareggi.slice(0, -1), somma(p.spareggi[p.spareggi.length - 1])] };
    return { ...s, partita: dopoIlTurno(aggiornata, ora) };
  }

  /** Stesse squadre e opzioni, punteggi da zero (CA-19). */
  function rivincita(s: Sessione): Sessione {
    return s.partita.fase.tipo === "fine" ? nuova(s.partita.config, s.usate) : s;
  }

  return { nuova, inizia, aggiorna, segna, pausa, riprendi, correggi, conferma, rivincita };
}

export type Motore = ReturnType<typeof creaMotore>;
