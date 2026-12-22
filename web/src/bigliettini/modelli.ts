/** Le manche, nell'ordine in cui si giocano. */
export const MANCHE = ["descrivi", "una-parola", "mimo"] as const;
export type Manche = (typeof MANCHE)[number];

export const DURATE_TURNO = [30, 45, 60, 90] as const;
/** `null` = illimitati. */
export const PASSA_TURNO = [0, 1, 3, null] as const;
export const NUMERI_SQUADRE = [2, 3, 4] as const;
export const MIN_PER_SQUADRA = 2;
export const MAX_GIOCATORI = 12;
export const MIN_A_TESTA = 1;
export const MAX_A_TESTA = 10;
export const MAX_TESTO = 40;
export const MAX_TEMA = 60;

export interface Opzioni {
  readonly aTesta: number;
  readonly squadre: (typeof NUMERI_SQUADRE)[number];
  readonly durata: (typeof DURATE_TURNO)[number];
  /** Sottoinsieme non vuoto di `MANCHE`, nello stesso ordine. */
  readonly manche: readonly Manche[];
  readonly passa: (typeof PASSA_TURNO)[number];
  readonly penalita: boolean;
  readonly tema: string;
}

export const OPZIONI_DEFAULT: Opzioni = {
  aTesta: 5,
  squadre: 2,
  durata: 45,
  manche: MANCHE,
  passa: 1,
  penalita: false,
  tema: "",
};

export const ESITI_TURNO = ["indovinato", "errore", "passato"] as const;
export type EsitoTurno = (typeof ESITI_TURNO)[number];

export interface Bigliettino {
  readonly id: string;
  readonly testo: string;
}

/** Una riga del turno. Lo stesso bigliettino puo' tornare piu' volte (D16). */
export interface Giocata {
  readonly id: string;
  readonly esito: EsitoTurno;
}

/** `da` = istante di comparsa, per ignorare i tocchi accidentali. */
export type FaseTurno =
  | { readonly tipo: "pronti"; readonly da: number }
  | { readonly tipo: "turno"; readonly inMano: string; readonly da: number; readonly fine: number; readonly giocate: readonly Giocata[] }
  | { readonly tipo: "pausa"; readonly inMano: string; readonly residuo: number; readonly giocate: readonly Giocata[] }
  | {
      readonly tipo: "riepilogo";
      readonly da: number;
      readonly giocate: readonly Giocata[];
      /** In mano allo scadere: torna nel sacchetto (D17). `null` se il sacchetto e' finito. */
      readonly scaduto: string | null;
    }
  | { readonly tipo: "fine" };

export interface PartitaBigliettini {
  readonly opzioni: Opzioni;
  /** Id dei giocatori per squadra, in ordine di rotazione. */
  readonly squadre: readonly (readonly string[])[];
  readonly bigliettini: readonly Bigliettino[];
  /** Id non ancora indovinati in questa manche, all'ultima conferma. */
  readonly sacchetto: readonly string[];
  /** Indice in `opzioni.manche`. */
  readonly manche: number;
  /** Punti per manche e squadra: `punti[manche][squadra]`. */
  readonly punti: readonly (readonly number[])[];
  readonly squadraDiTurno: number;
  /** Per ogni squadra, l'indice di chi suggerisce al prossimo turno. */
  readonly rotazione: readonly number[];
  /** Identificativo del turno: cresce sempre, anche tra una rivincita e l'altra (CA-40). */
  readonly turno: number;
  readonly fase: FaseTurno;
}
