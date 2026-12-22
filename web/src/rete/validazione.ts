// CA-39: ogni messaggio in arrivo si rilegge campo per campo. Fuori formato -> null, mai un'eccezione.
import {
  DURATE_TURNO,
  ESITI_TURNO,
  MANCHE,
  MAX_A_TESTA,
  MAX_GIOCATORI,
  MAX_TEMA,
  MIN_A_TESTA,
  NUMERI_SQUADRE,
  PASSA_TURNO,
  type Opzioni,
} from "../bigliettini/modelli";
import { ripulisci } from "../bigliettini/scrittura";
import { booleano, FormatoErrato, intero, lista, oggetto, oNull, pretendi, stringa, unoDi } from "../data/lettura";
import { MAX_NOME } from "../gioco/modelli";
import {
  MOTIVI_CHIUSURA,
  MOTIVI_RIFIUTO,
  type MessaggioGuest,
  type MessaggioHost,
  type Vista,
  type VistaPartita,
} from "./contratto";
import { codiceValido } from "./codice";

/** Tetto grezzo per i testi in arrivo; la lunghezza vera la giudica `erroriConsegna`. */
const MAX_GREZZO = 500;
const MAX_ID = 64;

function prova<T>(f: () => T): T | null {
  try {
    return f();
  } catch {
    return null;
  }
}

/** Nome ripulito, o errore se vuoto o troppo lungo (CA-28). */
export function leggiNome(v: unknown): string {
  const nome = ripulisci(stringa(v, MAX_GREZZO));
  pretendi(nome !== "" && nome.length <= MAX_NOME);
  return nome;
}

export function leggiOpzioni(v: unknown): Opzioni {
  const o = oggetto(v);
  const scelte = lista(o.manche, (x) => unoDi(MANCHE, x), MANCHE.length);
  pretendi(scelte.length > 0);
  return {
    aTesta: intero(o.aTesta, MIN_A_TESTA, MAX_A_TESTA),
    squadre: unoDi(NUMERI_SQUADRE, o.squadre),
    durata: unoDi(DURATE_TURNO, o.durata),
    manche: MANCHE.filter((m) => scelte.includes(m)),
    passa: unoDi(PASSA_TURNO, o.passa),
    penalita: booleano(o.penalita),
    tema: ripulisci(stringa(o.tema, MAX_TEMA)),
  };
}

export function leggiMessaggioGuest(grezzo: unknown): MessaggioGuest | null {
  return prova((): MessaggioGuest => {
    const m = oggetto(grezzo);
    const turno = () => intero(m.turno, 0);
    switch (m.tipo) {
      case "unisciti": {
        const base = { tipo: "unisciti", protocollo: intero(m.protocollo, 0), nome: leggiNome(m.nome) } as const;
        return m.token === undefined ? base : { ...base, token: stringa(m.token, MAX_ID) };
      }
      case "scegli":
        return { tipo: "scegli", squadra: intero(m.squadra, 0, 3) };
      case "consegna":
        return { tipo: "consegna", testi: lista(m.testi, (x) => stringa(x, MAX_GREZZO), MAX_A_TESTA) };
      case "inizia":
      case "pausa":
      case "riprendi":
      case "conferma":
        return { tipo: m.tipo, turno: turno() };
      case "segna":
        return {
          tipo: "segna",
          turno: turno(),
          bigliettino: stringa(m.bigliettino, MAX_ID),
          mossa: intero(m.mossa, 0),
          esito: unoDi(ESITI_TURNO, m.esito),
        };
      case "correggi":
        return { tipo: "correggi", turno: turno(), indice: intero(m.indice, 0), esito: unoDi(ESITI_TURNO, m.esito) };
      case "ritira":
      case "esci":
      case "battito":
        return { tipo: m.tipo };
      default:
        throw new FormatoErrato();
    }
  });
}

function leggiVistaPartita(v: unknown, opzioni: Opzioni): VistaPartita {
  const o = oggetto(v);
  const punti = lista(o.punti, (m) => lista(m, (x) => intero(x)));
  pretendi(punti.length === opzioni.manche.length && punti.every((m) => m.length === opzioni.squadre));
  return {
    turno: intero(o.turno, 0),
    manche: intero(o.manche, 0, opzioni.manche.length - 1),
    squadraDiTurno: intero(o.squadraDiTurno, 0, opzioni.squadre - 1),
    suggeritore: stringa(o.suggeritore, MAX_ID),
    fase: unoDi(["pronti", "turno", "pausa", "riepilogo", "fine"] as const, o.fase),
    residuoMs: intero(o.residuoMs, 0),
    rimasti: intero(o.rimasti, 0),
    passaRimasti: oNull(o.passaRimasti, (x) => intero(x, 0)),
    punti,
    mano: oNull(o.mano, (x) => {
      const m = oggetto(x);
      return { id: stringa(m.id, MAX_ID), mossa: intero(m.mossa, 0), testo: stringa(m.testo, MAX_GREZZO) };
    }),
    riepilogo: oNull(o.riepilogo, (x) => {
      const r = oggetto(x);
      return {
        righe: lista(r.righe, (y) => {
          const riga = oggetto(y);
          return { testo: stringa(riga.testo, MAX_GREZZO), esito: unoDi(ESITI_TURNO, riga.esito) };
        }),
        scaduto: oNull(r.scaduto, (y) => stringa(y, MAX_GREZZO)),
      };
    }),
  };
}

export function leggiVista(v: unknown): Vista {
  const o = oggetto(v);
  const opzioni = leggiOpzioni(o.opzioni);
  const codice = stringa(o.codice);
  pretendi(codiceValido(codice));
  const vista: Vista = {
    codice,
    opzioni,
    fase: unoDi(["lobby", "scrittura", "partita"] as const, o.fase),
    io: stringa(o.io, MAX_ID),
    host: stringa(o.host, MAX_ID),
    giocatori: lista(
      o.giocatori,
      (x) => {
        const g = oggetto(x);
        return {
          id: stringa(g.id, MAX_ID),
          nome: leggiNome(g.nome),
          squadra: oNull(g.squadra, (y) => intero(y, 0, opzioni.squadre - 1)),
          connesso: booleano(g.connesso),
          consegnato: booleano(g.consegnato),
        };
      },
      MAX_GIOCATORI,
    ),
    miei: oNull(o.miei, (x) => lista(x, (y) => stringa(y, MAX_GREZZO), MAX_A_TESTA)),
    partita: oNull(o.partita, (x) => leggiVistaPartita(x, opzioni)),
  };
  pretendi((vista.fase === "partita") === (vista.partita !== null));
  pretendi(vista.giocatori.some((g) => g.id === vista.io));
  return vista;
}

export function leggiMessaggioHost(grezzo: unknown): MessaggioHost | null {
  return prova((): MessaggioHost => {
    const m = oggetto(grezzo);
    switch (m.tipo) {
      case "benvenuto":
        return { tipo: "benvenuto", token: stringa(m.token, MAX_ID) };
      case "stato":
        return { tipo: "stato", vista: leggiVista(m.vista) };
      case "battito":
        return { tipo: "battito", turno: intero(m.turno, 0), residuoMs: intero(m.residuoMs, 0) };
      case "consegnaRifiutata":
        return {
          tipo: "consegnaRifiutata",
          errori: lista(
            m.errori,
            (x) => {
              const e = oggetto(x);
              return {
                indice: intero(e.indice, 0, MAX_A_TESTA - 1),
                motivo: unoDi(["vuoto", "lungo", "presente"] as const, e.motivo),
              };
            },
            MAX_A_TESTA,
          ),
        };
      case "errore":
        return { tipo: "errore", motivo: unoDi(MOTIVI_RIFIUTO, m.motivo) };
      case "chiusa":
        return { tipo: "chiusa", motivo: unoDi(MOTIVI_CHIUSURA, m.motivo) };
      default:
        throw new FormatoErrato();
    }
  });
}
