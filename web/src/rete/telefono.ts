import type { ErroreTesto } from "../bigliettini/scrittura";
import type { MessaggioGuest, MotivoChiusura, MotivoRifiuto, Vista } from "./contratto";
import type { GuastoRete } from "./trasporto";

export type StatoCollegamento =
  | "connessione"
  | "attivo"
  /** Ospite: l'host non risponde, si riprova. */
  | "attesa-host"
  /** Host: la stanza salvata si sta riaprendo. */
  | "riapertura";

/** Cio' che l'interfaccia riceve, uguale per host e ospite. */
export interface Ascolto {
  collegamento(stato: StatoCollegamento): void;
  vista(v: Vista): void;
  /** Tempo residuo secondo l'host. */
  tempo(turno: number, residuoMs: number): void;
  consegnaRifiutata(errori: readonly ErroreTesto[]): void;
  /** Non si e' entrati: `errore` da mostrare, nulla da riprovare da soli. */
  fallito(errore: GuastoRete | MotivoRifiuto): void;
  /** La stanza non c'e' piu' per questo telefono. */
  chiusa(motivo: MotivoChiusura | "non-in-stanza"): void;
}

export interface Telefono {
  invia(m: MessaggioGuest): void;
  /** Ritorno in primo piano, o rete tornata. */
  risveglia(): void;
  /** App in secondo piano o pagina che si chiude (D14). */
  sospendi(): void;
  /** Esce davvero dalla stanza (D19). */
  esci(): void;
  /** Rinuncia alla stanza anche se l'host non risponde: niente piu' rientro. */
  dimentica(): void;
  /** Smonta tutto senza uscire: la stanza resta ripristinabile. */
  ferma(): void;
}

export const BATTITO_MS = 1_000;
/** Silenzio oltre il quale l'altro e' considerato caduto. */
export const SILENZIO_MS = 8_000;
/** Un salto piu' lungo tra due battiti vuol dire che questo telefono era sospeso, non che gli altri tacevano. */
export const SALTO_MS = 3_000;
