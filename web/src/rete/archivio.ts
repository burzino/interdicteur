// Salvataggi della stanza, separati da quelli della Classica (CA-46). Modulo leggero: non carica PeerJS.
import {
  ESITI_TURNO,
  MAX_A_TESTA,
  MAX_GIOCATORI,
  MIN_PER_SQUADRA,
  type FaseTurno,
  type Giocata,
  type PartitaBigliettini,
} from "../bigliettini/modelli";
import { pausa } from "../bigliettini/partita";
import type { ArchivioStorage } from "../data/archivio";
import { FormatoErrato, intero, leggiJson, lista, oggetto, oNull, pretendi, rimuovi, scriviJson, stringa, unoDi } from "../data/lettura";
import { codiceValido } from "./codice";
import type { Stanza } from "./stanza";
import { leggiNome, leggiOpzioni } from "./validazione";

export const CHIAVI_STANZA = {
  stanza: "interdicteur.stanza",
  ospite: "interdicteur.ospite",
  bozza: "interdicteur.bozza",
  nome: "interdicteur.nome",
} as const;

/** Da aumentare quando cambia la forma di `Stanza`. */
export const FORMATO_STANZA = 1;

export interface SessioneOspite {
  readonly codice: string;
  readonly token: string;
}
export interface Bozza {
  readonly codice: string;
  readonly testi: readonly string[];
}

function codice(v: unknown): string {
  const c = stringa(v);
  pretendi(codiceValido(c));
  return c;
}

/** Le fasi salvate sono ferme; `da: 0` = nessuna attesa dopo un ricaricamento. */
function leggiFase(v: unknown, id: (x: unknown) => string, durataMs: number): FaseTurno {
  const o = oggetto(v);
  const giocate = () =>
    lista(o.giocate, (x): Giocata => {
      const g = oggetto(x);
      return { id: id(g.id), esito: unoDi(ESITI_TURNO, g.esito) };
    });
  switch (o.tipo) {
    case "pronti":
      return { tipo: "pronti", da: 0 };
    case "pausa":
      return { tipo: "pausa", inMano: id(o.inMano), residuo: intero(o.residuo, 1, durataMs), giocate: giocate() };
    case "riepilogo":
      return { tipo: "riepilogo", da: 0, giocate: giocate(), scaduto: oNull(o.scaduto, id) };
    case "fine":
      return { tipo: "fine" };
    default:
      throw new FormatoErrato();
  }
}

function leggiPartita(v: unknown, opzioni: Stanza["opzioni"], giocatore: (x: unknown) => string): PartitaBigliettini {
  const o = oggetto(v);
  const squadre = lista(o.squadre, (s) => lista(s, giocatore));
  pretendi(squadre.length === opzioni.squadre && squadre.every((s) => s.length >= MIN_PER_SQUADRA));
  const bigliettini = lista(o.bigliettini, (x) => {
    const b = oggetto(x);
    return { id: stringa(b.id), testo: stringa(b.testo) };
  });
  const noti = new Set(bigliettini.map((b) => b.id));
  const id = (x: unknown): string => {
    const s = stringa(x);
    pretendi(noti.has(s));
    return s;
  };
  const punti = lista(o.punti, (m) => lista(m, (x) => intero(x)));
  pretendi(punti.length === opzioni.manche.length && punti.every((m) => m.length === squadre.length));
  const rotazione = lista(o.rotazione, (x) => intero(x, 0));
  pretendi(rotazione.length === squadre.length && rotazione.every((r, i) => r < squadre[i].length));
  const partita: PartitaBigliettini = {
    opzioni,
    squadre,
    bigliettini,
    sacchetto: lista(o.sacchetto, id),
    manche: intero(o.manche, 0, opzioni.manche.length - 1),
    punti,
    squadraDiTurno: intero(o.squadraDiTurno, 0, squadre.length - 1),
    rotazione,
    turno: intero(o.turno, 0),
    fase: leggiFase(o.fase, id, opzioni.durata * 1000),
  };
  pretendi(partita.fase.tipo === "fine" || partita.sacchetto.length > 0);
  return partita;
}

function leggiStanza(v: unknown): Stanza {
  const o = oggetto(v);
  pretendi(o.formato === FORMATO_STANZA);
  const opzioni = leggiOpzioni(o.opzioni);
  const giocatori = lista(
    o.giocatori,
    (x) => {
      const g = oggetto(x);
      return {
        id: stringa(g.id),
        nome: leggiNome(g.nome),
        squadra: oNull(g.squadra, (y) => intero(y, 0, opzioni.squadre - 1)),
      };
    },
    MAX_GIOCATORI,
  );
  const giocatore = (x: unknown): string => {
    const id = stringa(x);
    pretendi(giocatori.some((g) => g.id === id));
    return id;
  };
  const fase = unoDi(["lobby", "scrittura", "partita"] as const, o.fase);
  const consegne = Object.fromEntries(
    Object.entries(oggetto(o.consegne)).map(([k, t]) => [giocatore(k), lista(t, (x) => stringa(x), MAX_A_TESTA)]),
  );
  const partita = oNull(o.partita, (x) => leggiPartita(x, opzioni, giocatore));
  pretendi((fase === "partita") === (partita !== null));
  return {
    codice: codice(o.codice),
    opzioni,
    fase,
    giocatori,
    host: giocatore(o.host),
    consegne,
    partita,
    token: Object.fromEntries(Object.entries(oggetto(o.token)).map(([t, id]) => [t, giocatore(id)])),
    connessioni: {},
    prossimoId: intero(o.prossimoId, 1),
    prossimoTurno: intero(o.prossimoTurno, 1),
  };
}

export function creaArchivioStanza(storage: ArchivioStorage) {
  return {
    leggiStanza: (): Stanza | null => leggiJson<Stanza | null>(storage, CHIAVI_STANZA.stanza, leggiStanza, null),
    /** Un turno in corso si salva in pausa, con il residuo di adesso (CA-44). */
    salvaStanza: (s: Stanza, ora: number): void =>
      scriviJson(storage, CHIAVI_STANZA.stanza, {
        formato: FORMATO_STANZA,
        ...s,
        connessioni: {},
        partita: s.partita && pausa(s.partita, ora),
      }),
    leggiOspite: (): SessioneOspite | null =>
      leggiJson<SessioneOspite | null>(
        storage,
        CHIAVI_STANZA.ospite,
        (v) => {
          const o = oggetto(v);
          return { codice: codice(o.codice), token: stringa(o.token, 64) };
        },
        null,
      ),
    salvaOspite: (s: SessioneOspite): void => scriviJson(storage, CHIAVI_STANZA.ospite, s),
    leggiBozza: (stanza: string): string[] =>
      leggiJson<string[]>(
        storage,
        CHIAVI_STANZA.bozza,
        (v) => {
          const o = oggetto(v);
          return o.codice === stanza ? lista(o.testi, (x) => stringa(x, 500), MAX_A_TESTA) : [];
        },
        [],
      ),
    salvaBozza: (b: Bozza): void => scriviJson(storage, CHIAVI_STANZA.bozza, b),
    cancellaBozza: (): void => rimuovi(storage, CHIAVI_STANZA.bozza),
    leggiNome: (): string => leggiJson(storage, CHIAVI_STANZA.nome, (v) => leggiNome(v), ""),
    salvaNome: (nome: string): void => scriviJson(storage, CHIAVI_STANZA.nome, nome),
    /** Stanza chiusa: resta solo il nome. */
    cancellaStanza: (): void => {
      rimuovi(storage, CHIAVI_STANZA.stanza);
      rimuovi(storage, CHIAVI_STANZA.bozza);
    },
    cancellaOspite: (): void => {
      rimuovi(storage, CHIAVI_STANZA.ospite);
      rimuovi(storage, CHIAVI_STANZA.bozza);
    },
  };
}
export type ArchivioStanza = ReturnType<typeof creaArchivioStanza>;
