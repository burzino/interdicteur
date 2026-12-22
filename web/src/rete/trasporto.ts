// Confine con la rete. Nessuna regola di gioco: i test usano un trasporto finto con la stessa interfaccia.

export type GuastoRete = "codice-occupato" | "codice-inesistente" | "broker" | "collegamento" | "non-supportato";

export class ErroreRete extends Error {
  constructor(readonly guasto: GuastoRete) {
    super(guasto);
  }
}

export interface AscoltoHost {
  messaggio(connessione: string, grezzo: unknown): void;
  caduta(connessione: string): void;
}
export interface AscoltoOspite {
  messaggio(grezzo: unknown): void;
  caduta(): void;
}
export interface TrasportoHost {
  invia(connessione: string, messaggio: unknown): void;
  /** Chiude una connessione dopo aver lasciato partire gli ultimi messaggi. */
  scollega(connessione: string): void;
  chiudi(): void;
}
export interface TrasportoOspite {
  invia(messaggio: unknown): void;
  chiudi(): void;
}

/** Le promesse falliscono solo con `ErroreRete`, entro un tempo limite. */
export interface Rete {
  /** `false` se il browser non ha WebRTC: inutile provare. */
  readonly supportata: boolean;
  apri(codice: string, ascolto: AscoltoHost): Promise<TrasportoHost>;
  collega(codice: string, ascolto: AscoltoOspite): Promise<TrasportoOspite>;
}
