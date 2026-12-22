// La stanza vista dall'host: funzioni pure, senza PeerJS, timer o DOM. Tutto cio' che esce passa da `vistaDi`.
import {
  MAX_GIOCATORI,
  MIN_PER_SQUADRA,
  type Opzioni,
  type PartitaBigliettini,
} from "../bigliettini/modelli";
import * as B from "../bigliettini/partita";
import { erroriConsegna, ripulisci } from "../bigliettini/scrittura";
import type { Casuale } from "../gioco/casuale";
import { normalizza } from "../gioco/configurazione";
import { generaToken } from "./codice";
import {
  PROTOCOLLO,
  type MessaggioGuest,
  type MessaggioHost,
  type MotivoChiusura,
  type MotivoRifiuto,
  type Vista,
  type VistaPartita,
} from "./contratto";
import { leggiMessaggioGuest, leggiNome, leggiOpzioni } from "./validazione";

export interface Giocatore {
  readonly id: string;
  readonly nome: string;
  readonly squadra: number | null;
}

export interface Stanza {
  readonly codice: string;
  readonly opzioni: Opzioni;
  readonly fase: "lobby" | "scrittura" | "partita";
  readonly giocatori: readonly Giocatore[];
  /** Id del giocatore host. */
  readonly host: string;
  /** Bigliettini consegnati, per giocatore. Vuoto fuori dalla scrittura. */
  readonly consegne: Readonly<Record<string, readonly string[]>>;
  readonly partita: PartitaBigliettini | null;
  /** Token di rientro -> id del giocatore. */
  readonly token: Readonly<Record<string, string>>;
  /** Connessione attiva -> id del giocatore. */
  readonly connessioni: Readonly<Record<string, string>>;
  readonly prossimoId: number;
  /** Primo turno della prossima partita: i numeri non si riusano (CA-40). */
  readonly prossimoTurno: number;
}

/** Connessione logica dell'host con la propria stanza: non passa dalla rete. */
export const CONNESSIONE_HOST = "host";

export interface Contesto {
  readonly ora: number;
  readonly casuale: Casuale;
}
export interface Uscita {
  readonly a: string;
  readonly messaggio: MessaggioHost;
}
export interface Risultato {
  readonly stanza: Stanza;
  readonly uscita: readonly Uscita[];
  /** Connessioni da chiudere dopo l'invio. */
  readonly scollega: readonly string[];
}

/** Comandi dell'host: non sono messaggi, dalla rete non si possono inviare (CA-39). */
export type Comando =
  | { tipo: "opzioni"; opzioni: Opzioni }
  | { tipo: "sposta"; giocatore: string; squadra: number | null }
  | { tipo: "mescola" }
  | { tipo: "rimuovi"; giocatore: string }
  | { tipo: "avviaScrittura" }
  | { tipo: "avviaPartita"; ancheSenza: boolean }
  | { tipo: "salta"; turno: number }
  | { tipo: "termina"; turno: number }
  | { tipo: "rivincita" }
  | { tipo: "lobby" };

// ---- Viste --------------------------------------------------------------------------------------

function vistaPartita(p: PartitaBigliettini, io: string, ora: number): VistaPartita {
  const f = p.fase;
  const suggeritore = B.suggeritore(p);
  const testo = (id: string) => p.bigliettini.find((b) => b.id === id)?.testo ?? "";
  const mio = io === suggeritore;
  const passa = B.passaRimasti(p);
  return {
    turno: p.turno,
    manche: p.manche,
    squadraDiTurno: p.squadraDiTurno,
    suggeritore,
    fase: f.tipo,
    residuoMs: Math.ceil(B.residuoMs(p, ora)),
    rimasti: B.rimasti(p),
    passaRimasti: passa === Infinity ? null : passa,
    punti: p.punti.map((m) => [...m]),
    // CA-38: gli unici due punti da cui esce il testo di un bigliettino in gioco
    mano: mio && f.tipo === "turno" ? { id: f.inMano, mossa: f.giocate.length, testo: testo(f.inMano) } : null,
    riepilogo:
      mio && f.tipo === "riepilogo"
        ? {
            righe: f.giocate.map((g) => ({ testo: testo(g.id), esito: g.esito })),
            scaduto: f.scaduto === null ? null : testo(f.scaduto),
          }
        : null,
  };
}

/** Cosa puo' sapere il giocatore `io`. Vale anche per l'host. */
export function vistaDi(s: Stanza, io: string, ora: number): Vista {
  const collegati = new Set(Object.values(s.connessioni));
  return {
    codice: s.codice,
    opzioni: s.opzioni,
    fase: s.fase,
    io,
    host: s.host,
    giocatori: s.giocatori.map((g) => ({
      id: g.id,
      nome: g.nome,
      squadra: g.squadra,
      connesso: collegati.has(g.id),
      consegnato: g.id in s.consegne,
    })),
    miei: s.fase === "scrittura" && io in s.consegne ? [...s.consegne[io]] : null,
    partita: s.partita ? vistaPartita(s.partita, io, ora) : null,
  };
}

function statoATutti(s: Stanza, ora: number): Uscita[] {
  return Object.entries(s.connessioni).map(([a, id]) => ({
    a,
    messaggio: { tipo: "stato", vista: vistaDi(s, id, ora) },
  }));
}

const invariata = (stanza: Stanza): Risultato => ({ stanza, uscita: [], scollega: [] });

/** Nuovo stato a tutti, oppure niente se la stanza e' la stessa. */
function diffondi(prima: Stanza, dopo: Stanza, ora: number, resto: Partial<Risultato> = {}): Risultato {
  if (dopo === prima) return invariata(prima);
  return { stanza: dopo, uscita: [...(resto.uscita ?? []), ...statoATutti(dopo, ora)], scollega: resto.scollega ?? [] };
}

function conPartita(s: Stanza, p: PartitaBigliettini | null): Stanza {
  return p === null || p === s.partita ? s : { ...s, partita: p };
}

// ---- Creazione e ingresso -----------------------------------------------------------------------

export function creaStanza(codice: string, nomeHost: string, opzioni: Opzioni, casuale: Casuale): Stanza {
  const id = "g1";
  return {
    codice,
    opzioni: leggiOpzioni(opzioni),
    fase: "lobby",
    giocatori: [{ id, nome: leggiNome(nomeHost), squadra: null }],
    host: id,
    consegne: {},
    partita: null,
    token: { [generaToken(casuale)]: id },
    connessioni: { [CONNESSIONE_HOST]: id },
    prossimoId: 2,
    prossimoTurno: 1,
  };
}

function rifiuta(s: Stanza, a: string, motivo: MotivoRifiuto): Risultato {
  return { stanza: s, uscita: [{ a, messaggio: { tipo: "errore", motivo } }], scollega: [] };
}

function unisciti(
  s: Stanza,
  conn: string,
  m: Extract<MessaggioGuest, { tipo: "unisciti" }>,
  { ora, casuale }: Contesto,
): Risultato {
  if (m.protocollo !== PROTOCOLLO) return rifiuta(s, conn, "versione");
  if (conn in s.connessioni) return invariata(s); // gia' presentato: messaggio duplicato
  if (m.token !== undefined) {
    const id = Object.hasOwn(s.token, m.token) ? s.token[m.token] : undefined;
    if (id === undefined || id === s.host) return rifiuta(s, conn, "non-in-stanza");
    // rientro: la connessione precedente dello stesso giocatore si ferma (D23)
    const vecchie = Object.keys(s.connessioni).filter((c) => s.connessioni[c] === id);
    const connessioni = Object.fromEntries(Object.entries(s.connessioni).filter(([, g]) => g !== id));
    return diffondi(s, { ...s, connessioni: { ...connessioni, [conn]: id } }, ora, {
      uscita: [
        ...vecchie.map((a): Uscita => ({ a, messaggio: { tipo: "chiusa", motivo: "altrove" } })),
        { a: conn, messaggio: { tipo: "benvenuto", token: m.token } },
      ],
      scollega: vecchie,
    });
  }
  if (s.fase !== "lobby") return rifiuta(s, conn, "iniziata");
  if (s.giocatori.length >= MAX_GIOCATORI) return rifiuta(s, conn, "piena");
  if (s.giocatori.some((g) => normalizza(g.nome) === normalizza(m.nome))) return rifiuta(s, conn, "nome-doppio");
  const id = `g${s.prossimoId}`;
  const token = generaToken(casuale);
  return diffondi(
    s,
    {
      ...s,
      giocatori: [...s.giocatori, { id, nome: m.nome, squadra: null }],
      token: { ...s.token, [token]: id },
      connessioni: { ...s.connessioni, [conn]: id },
      prossimoId: s.prossimoId + 1,
    },
    ora,
    { uscita: [{ a: conn, messaggio: { tipo: "benvenuto", token } }] },
  );
}

/** Toglie il giocatore e tutto cio' che lo riguarda. Solo prima della partita. */
function togli(s: Stanza, id: string, motivo: MotivoChiusura | null, ora: number): Risultato {
  if (s.fase === "partita" || id === s.host || !s.giocatori.some((g) => g.id === id)) return invariata(s);
  const senza = <T>(o: Readonly<Record<string, T>>, tieni: (k: string, v: T) => boolean) =>
    Object.fromEntries(Object.entries(o).filter(([k, v]) => tieni(k, v)));
  const vecchie = Object.keys(s.connessioni).filter((c) => s.connessioni[c] === id);
  return diffondi(
    s,
    {
      ...s,
      giocatori: s.giocatori.filter((g) => g.id !== id),
      consegne: senza(s.consegne, (k) => k !== id),
      token: senza(s.token, (_, v) => v !== id),
      connessioni: senza(s.connessioni, (_, v) => v !== id),
    },
    ora,
    {
      uscita: motivo === null ? [] : vecchie.map((a) => ({ a, messaggio: { tipo: "chiusa", motivo } })),
      scollega: vecchie,
    },
  );
}

/** La connessione non c'e' piu': il posto resta. Se era il suggeritore, il turno va in pausa (CA-42). */
export function connessioneCaduta(s: Stanza, conn: string, ora: number): Risultato {
  const id = Object.hasOwn(s.connessioni, conn) ? s.connessioni[conn] : undefined;
  if (id === undefined || conn === CONNESSIONE_HOST) return invariata(s);
  const connessioni = Object.fromEntries(Object.entries(s.connessioni).filter(([c]) => c !== conn));
  const partita = s.partita && B.suggeritore(s.partita) === id ? B.pausa(s.partita, ora) : s.partita;
  return diffondi(s, { ...s, connessioni, partita }, ora);
}

// ---- Messaggi dei giocatori ---------------------------------------------------------------------

function assegna(s: Stanza, id: string, squadra: number | null): Stanza {
  if (s.fase !== "lobby" || (squadra !== null && (squadra < 0 || squadra >= s.opzioni.squadre))) return s;
  const g = s.giocatori.find((x) => x.id === id);
  if (!g || g.squadra === squadra) return s;
  return { ...s, giocatori: s.giocatori.map((x) => (x.id === id ? { ...x, squadra } : x)) };
}

function consegna(s: Stanza, conn: string, id: string, testi: readonly string[], ora: number): Risultato {
  if (s.fase !== "scrittura" || id in s.consegne) return invariata(s);
  // chi ne manda meno del dovuto ha lasciato vuoti gli ultimi (D20)
  const completi = Array.from({ length: s.opzioni.aTesta }, (_, i) => testi[i] ?? "");
  const errori = erroriConsegna(completi, Object.values(s.consegne).flat());
  if (errori.length > 0) {
    return { stanza: s, uscita: [{ a: conn, messaggio: { tipo: "consegnaRifiutata", errori } }], scollega: [] };
  }
  return diffondi(s, { ...s, consegne: { ...s.consegne, [id]: completi.map(ripulisci) } }, ora);
}

/** Azioni del turno: solo dal suggeritore e solo se si riferiscono al turno in corso (CA-40). */
function azioneDiTurno(
  s: Stanza,
  id: string,
  m: Extract<MessaggioGuest, { turno: number }>,
  { ora, casuale }: Contesto,
): Stanza {
  const p = s.partita;
  if (p === null || m.turno !== p.turno || B.suggeritore(p) !== id) return s;
  switch (m.tipo) {
    case "inizia":
      return conPartita(s, B.inizia(p, ora, casuale));
    case "segna":
      return conPartita(s, B.segna(p, m, ora, casuale));
    case "pausa":
      return conPartita(s, B.pausa(p, ora));
    case "riprendi":
      return conPartita(s, B.riprendi(p, ora));
    case "correggi":
      return conPartita(s, B.correggi(p, m.indice, m.esito));
    case "conferma":
      return conPartita(s, B.conferma(p, ora));
  }
}

/** Messaggio di un giocatore. Non valido, fuori fase o senza diritto: ignorato (CA-39). */
export function gestisci(s: Stanza, conn: string, grezzo: unknown, c: Contesto): Risultato {
  const m = leggiMessaggioGuest(grezzo);
  if (m === null) return invariata(s);
  if (m.tipo === "unisciti") return unisciti(s, conn, m, c);
  const id = Object.hasOwn(s.connessioni, conn) ? s.connessioni[conn] : undefined;
  if (id === undefined) return invariata(s);
  switch (m.tipo) {
    case "battito":
      return invariata(s);
    case "scegli":
      return diffondi(s, assegna(s, id, m.squadra), c.ora);
    case "consegna":
      return consegna(s, conn, id, m.testi, c.ora);
    case "ritira": {
      if (s.fase !== "scrittura" || !(id in s.consegne)) return invariata(s);
      const consegne = Object.fromEntries(Object.entries(s.consegne).filter(([k]) => k !== id));
      return diffondi(s, { ...s, consegne }, c.ora);
    }
    case "esci": {
      if (s.fase !== "partita") return togli(s, id, null, c.ora);
      return { ...connessioneCaduta(s, conn, c.ora), scollega: conn === CONNESSIONE_HOST ? [] : [conn] }; // D19
    }
    default:
      return diffondi(s, azioneDiTurno(s, id, m, c), c.ora);
  }
}

// ---- Comandi dell'host --------------------------------------------------------------------------

export type Blocco = "senza-squadra" | "squadra-piccola" | "nessun-bigliettino";

type PerBlocco = Pick<Vista, "fase" | "opzioni" | "giocatori">;

/** Perche' non si puo' andare avanti, o `null`. Usato anche dall'interfaccia. */
export function blocco(v: PerBlocco): Blocco | null {
  if (v.giocatori.some((g) => g.squadra === null)) return "senza-squadra";
  for (let i = 0; i < v.opzioni.squadre; i++) {
    if (v.giocatori.filter((g) => g.squadra === i).length < MIN_PER_SQUADRA) return "squadra-piccola";
  }
  if (v.fase === "scrittura" && !v.giocatori.some((g) => g.consegnato)) return "nessun-bigliettino";
  return null;
}

const finita = (s: Stanza) => s.partita?.fase.tipo === "fine";

/** Fuori dalla partita, ricordando il numero di turno raggiunto. */
function senzaPartita(s: Stanza, fase: "lobby" | "scrittura"): Stanza {
  return { ...s, fase, consegne: {}, partita: null, prossimoTurno: s.partita?.turno ?? s.prossimoTurno };
}

export function comanda(s: Stanza, comando: Comando, { ora, casuale }: Contesto): Risultato {
  const vai = (dopo: Stanza) => diffondi(s, dopo, ora);
  switch (comando.tipo) {
    case "opzioni": {
      if (s.fase !== "lobby") return invariata(s);
      const opzioni = leggiOpzioni(comando.opzioni);
      const giocatori = s.giocatori.map((g) =>
        g.squadra !== null && g.squadra >= opzioni.squadre ? { ...g, squadra: null } : g,
      );
      return vai({ ...s, opzioni, giocatori });
    }
    case "sposta":
      return vai(assegna(s, comando.giocatore, comando.squadra));
    case "mescola": {
      if (s.fase !== "lobby") return invariata(s);
      const ordine = B.mescola(s.giocatori.map((g) => g.id), casuale);
      return vai({
        ...s,
        giocatori: s.giocatori.map((g) => ({ ...g, squadra: ordine.indexOf(g.id) % s.opzioni.squadre })),
      });
    }
    case "rimuovi":
      return togli(s, comando.giocatore, "rimosso", ora);
    case "avviaScrittura":
      if (s.fase !== "lobby" || blocco(vistaDi(s, s.host, ora)) !== null) return invariata(s);
      return vai({ ...s, fase: "scrittura", consegne: {} });
    case "avviaPartita": {
      if (s.fase !== "scrittura" || blocco(vistaDi(s, s.host, ora)) !== null) return invariata(s);
      if (!comando.ancheSenza && s.giocatori.some((g) => !(g.id in s.consegne))) return invariata(s);
      const squadre = Array.from({ length: s.opzioni.squadre }, (_, i) =>
        s.giocatori.filter((g) => g.squadra === i).map((g) => g.id),
      );
      const testi = Object.values(s.consegne).flat();
      const partita = B.creaPartita(s.opzioni, squadre, testi, casuale, ora, s.prossimoTurno);
      return vai({ ...s, fase: "partita", consegne: {}, partita });
    }
    case "salta":
      return s.partita?.turno === comando.turno ? vai(conPartita(s, B.salta(s.partita, ora))) : invariata(s);
    case "termina":
      return s.partita?.turno === comando.turno ? vai(conPartita(s, B.termina(s.partita, ora))) : invariata(s);
    case "rivincita":
      return finita(s) ? vai(senzaPartita(s, "scrittura")) : invariata(s);
    case "lobby":
      return s.fase === "scrittura" || finita(s) ? vai(senzaPartita(s, "lobby")) : invariata(s);
  }
}

// ---- Tempo --------------------------------------------------------------------------------------

export function aggiorna(s: Stanza, ora: number): Risultato {
  return s.partita ? diffondi(s, conPartita(s, B.aggiorna(s.partita, ora)), ora) : invariata(s);
}

/** L'host lascia l'app: turno in pausa (D14). */
export function sospendi(s: Stanza, ora: number): Risultato {
  return s.partita ? diffondi(s, conPartita(s, B.pausa(s.partita, ora)), ora) : invariata(s);
}

