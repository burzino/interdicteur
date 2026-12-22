// Contratto dei messaggi (docs/specifiche.md §6). Solo tipi e costanti.
import type { EsitoTurno, Opzioni } from "../bigliettini/modelli";
import type { ErroreTesto } from "../bigliettini/scrittura";

/** Da aumentare quando il contratto non e' piu' compatibile con le versioni precedenti dell'app. */
export const PROTOCOLLO = 1;

// ---- Guest -> host ----
export type MessaggioGuest =
  | { tipo: "unisciti"; protocollo: number; nome: string; token?: string }
  | { tipo: "scegli"; squadra: number }
  | { tipo: "consegna"; testi: string[] }
  | { tipo: "ritira" }
  | { tipo: "inizia" | "pausa" | "riprendi" | "conferma"; turno: number }
  | { tipo: "segna"; turno: number; bigliettino: string; mossa: number; esito: EsitoTurno }
  | { tipo: "correggi"; turno: number; indice: number; esito: EsitoTurno }
  | { tipo: "esci" }
  | { tipo: "battito" };

// ---- Vista di un giocatore ----
export interface GiocatoreVista {
  id: string;
  nome: string;
  squadra: number | null;
  connesso: boolean;
  consegnato: boolean;
}

export interface VistaPartita {
  turno: number;
  manche: number;
  squadraDiTurno: number;
  /** Id del giocatore che suggerisce. */
  suggeritore: string;
  fase: "pronti" | "turno" | "pausa" | "riepilogo" | "fine";
  /** Tempo residuo, mai un orario: gli orologi dei telefoni differiscono (CA-41). */
  residuoMs: number;
  rimasti: number;
  /** `null` = illimitati. */
  passaRimasti: number | null;
  /** `punti[manche][squadra]`, all'ultima conferma. */
  punti: number[][];
  /** Solo per il suggeritore, solo a turno in corso (CA-38). */
  mano: { id: string; mossa: number; testo: string } | null;
  /** Solo per il suggeritore, solo nel riepilogo (CA-38). */
  riepilogo: { righe: { testo: string; esito: EsitoTurno }[]; scaduto: string | null } | null;
}

export interface Vista {
  codice: string;
  opzioni: Opzioni;
  fase: "lobby" | "scrittura" | "partita";
  io: string;
  host: string;
  giocatori: GiocatoreVista[];
  /** I miei bigliettini consegnati, solo in scrittura (CA-38). */
  miei: string[] | null;
  partita: VistaPartita | null;
}

// ---- Host -> guest ----
export const MOTIVI_RIFIUTO = ["piena", "iniziata", "nome-doppio", "non-in-stanza", "versione"] as const;
export type MotivoRifiuto = (typeof MOTIVI_RIFIUTO)[number];
export const MOTIVI_CHIUSURA = ["chiusa", "rimosso", "altrove"] as const;
export type MotivoChiusura = (typeof MOTIVI_CHIUSURA)[number];

export type MessaggioHost =
  | { tipo: "benvenuto"; token: string }
  | { tipo: "stato"; vista: Vista }
  | { tipo: "battito"; turno: number; residuoMs: number }
  | { tipo: "consegnaRifiutata"; errori: ErroreTesto[] }
  | { tipo: "errore"; motivo: MotivoRifiuto }
  | { tipo: "chiusa"; motivo: MotivoChiusura };
