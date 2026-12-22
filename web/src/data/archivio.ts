import { configurazioneDefault, erroreConfigurazione, nomiDoppi, nomiEffettivi } from "../gioco/configurazione";
import {
  DURATE,
  ESITI,
  LIMITI_PASSA,
  MAX_GIRI,
  MAX_NOME,
  MAX_SQUADRE,
  MIN_GIRI,
  MIN_SQUADRE,
  type CartaGiocata,
  type Configurazione,
  type Fase,
  type Partita,
} from "../gioco/modelli";
import { congela } from "../gioco/partita";
import { squadreInGioco } from "../gioco/punteggi";
import { booleano, FormatoErrato, intero, leggiJson, lista, oggetto, pretendi, scriviJson, stringa, unoDi } from "./lettura";
import { esisteCarta, ID_CATEGORIE, VERSIONE_CARTE } from "./carte";

/** Sottoinsieme di Storage: in produzione `localStorage`, nei test una Map in memoria. */
export interface ArchivioStorage {
  getItem(chiave: string): string | null;
  setItem(chiave: string, valore: string): void;
  removeItem(chiave: string): void;
}

export function storageInMemoria(): ArchivioStorage {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

export const CHIAVI = {
  configurazione: "interdicteur.configurazione",
  partita: "interdicteur.partita",
  mazzo: "interdicteur.mazzo",
  /** Letta anche dallo script in index.html, prima del primo disegno. */
  aspetto: "interdicteur.aspetto",
} as const;

/** Da aumentare quando cambia la forma di `Partita`: i salvataggi vecchi si scartano (CA-13). */
export const FORMATO_PARTITA = 1;

export const TEMI = ["SISTEMA", "CHIARO", "SCURO", "ALTO_CONTRASTO"] as const;
export type Tema = (typeof TEMI)[number];

export interface Aspetto {
  readonly tema: Tema;
  readonly suoni: boolean;
  readonly vibrazione: boolean;
}
export const ASPETTO_DEFAULT: Aspetto = { tema: "SISTEMA", suoni: true, vibrazione: true };

function idCarta(v: unknown): string {
  const id = stringa(v);
  pretendi(esisteCarta(id));
  return id;
}

function leggiConfig(v: unknown): Configurazione {
  const o = oggetto(v);
  const squadre = lista(o.squadre, stringa);
  pretendi(squadre.length >= MIN_SQUADRE && squadre.length <= MAX_SQUADRE);
  pretendi(squadre.every((s) => s.length <= MAX_NOME));
  return {
    squadre,
    durata: unoDi(DURATE, o.durata),
    giri: intero(o.giri, MIN_GIRI, MAX_GIRI),
    passa: unoDi(LIMITI_PASSA, o.passa),
    penalita: booleano(o.penalita),
    categorie: [...new Set(lista(o.categorie, (x) => unoDi(ID_CATEGORIE, x)))],
  };
}

function leggiGiocata(v: unknown): CartaGiocata {
  const o = oggetto(v);
  return { id: idCarta(o.id), esito: unoDi(ESITI, o.esito) };
}

/** Le fasi salvate sono solo quelle ferme (`congela`). `da: 0`: nessuna attesa dopo un ricaricamento. */
function leggiFase(v: unknown, config: Configurazione): Fase {
  const o = oggetto(v);
  switch (o.tipo) {
    case "pronti":
      return { tipo: "pronti", da: 0 };
    case "pausa":
      return {
        tipo: "pausa",
        carta: idCarta(o.carta),
        residuo: intero(o.residuo, 1, config.durata * 1000),
        giocate: lista(o.giocate, leggiGiocata),
      };
    case "riepilogo":
      return { tipo: "riepilogo", da: 0, giocate: lista(o.giocate, leggiGiocata), scaduta: idCarta(o.scaduta) };
    case "fine":
      return { tipo: "fine" };
    default:
      throw new FormatoErrato();
  }
}

function leggiPartita(v: unknown): Partita {
  const o = oggetto(v);
  pretendi(o.formato === FORMATO_PARTITA && o.versioneCarte === VERSIONE_CARTE);
  const config = leggiConfig(o.config);
  pretendi(erroreConfigurazione(config) === null);
  const n = config.squadre.length;
  const punteggi = lista(o.punteggi, (x) => intero(x));
  pretendi(punteggi.length === n);
  const spareggi = lista(o.spareggi, (s) => {
    const punti = lista(s, (x) => (x === null ? null : intero(x)));
    pretendi(punti.length === n && punti.filter((x) => x !== null).length >= 2);
    return punti;
  });
  const partita: Partita = {
    config,
    punteggi,
    spareggi,
    giro: intero(o.giro, 1, config.giri),
    posizione: intero(o.posizione, 0),
    fase: leggiFase(o.fase, config),
  };
  pretendi(partita.posizione < squadreInGioco(partita).length);
  return partita;
}

// ---- Archivio -----------------------------------------------------------------------------------

/** Letture mai in errore (dato assente o guasto -> predefinito), scritture fallite ignorate (CA-13). */
export function creaArchivio(storage: ArchivioStorage) {
  const leggi = <T>(chiave: string, lettore: (v: unknown) => T, predefinito: T): T =>
    leggiJson(storage, chiave, lettore, predefinito);
  const scrivi = (chiave: string, valore: unknown): void => scriviJson(storage, chiave, valore);

  return {
    leggiConfigurazione: (): Configurazione => {
      const predefinita = configurazioneDefault(ID_CATEGORIE);
      const c = leggi(CHIAVI.configurazione, leggiConfig, predefinita);
      return c.categorie.length === 0 || nomiDoppi(c.squadre).length > 0 ? predefinita : c;
    },
    salvaConfigurazione: (c: Configurazione): void =>
      scrivi(CHIAVI.configurazione, { ...c, squadre: nomiEffettivi(c.squadre) }),

    leggiPartita: (): Partita | null => leggi<Partita | null>(CHIAVI.partita, leggiPartita, null),
    /** Salva la partita ferma: un turno in corso diventa una pausa con il residuo di adesso (CA-12). */
    salvaPartita: (p: Partita, ora: number): void =>
      scrivi(CHIAVI.partita, { formato: FORMATO_PARTITA, versioneCarte: VERSIONE_CARTE, ...congela(p, ora) }),

    leggiUsate: (): string[] => leggi(CHIAVI.mazzo, (v) => lista(v, stringa).filter(esisteCarta), []),
    salvaUsate: (usate: readonly string[]): void => scrivi(CHIAVI.mazzo, usate),

    leggiAspetto: (): Aspetto =>
      leggi(
        CHIAVI.aspetto,
        (v) => {
          const o = oggetto(v);
          return {
            tema: TEMI.find((t) => t === o.tema) ?? ASPETTO_DEFAULT.tema,
            suoni: typeof o.suoni === "boolean" ? o.suoni : ASPETTO_DEFAULT.suoni,
            vibrazione: typeof o.vibrazione === "boolean" ? o.vibrazione : ASPETTO_DEFAULT.vibrazione,
          };
        },
        ASPETTO_DEFAULT,
      ),
    salvaAspetto: (a: Aspetto): void => scrivi(CHIAVI.aspetto, a),
  };
}

export type Archivio = ReturnType<typeof creaArchivio>;

/** `localStorage`, o la memoria se il browser lo nega. */
export function storageDelBrowser(): ArchivioStorage {
  try {
    return window.localStorage;
  } catch {
    return storageInMemoria();
  }
}
