export interface Carta {
  readonly id: string;
  readonly categoria: string;
  readonly parola: string;
  readonly vietate: readonly string[];
}

export const DURATE = [30, 60, 90, 120] as const;
export type Durata = (typeof DURATE)[number];

/** `null` = illimitati. */
export const LIMITI_PASSA = [0, 1, 3, 5, null] as const;
export type LimitePassa = (typeof LIMITI_PASSA)[number];

export const MIN_SQUADRE = 2;
export const MAX_SQUADRE = 4;
export const MIN_GIRI = 1;
export const MAX_GIRI = 10;
export const MAX_NOME = 20;

export interface Configurazione {
  readonly squadre: readonly string[];
  readonly durata: Durata;
  readonly giri: number;
  readonly passa: LimitePassa;
  readonly penalita: boolean;
  /** Id delle categorie scelte. */
  readonly categorie: readonly string[];
}

export type Esito = "indovinata" | "vietata" | "passata";
export const ESITI: readonly Esito[] = ["indovinata", "vietata", "passata"];

export interface CartaGiocata {
  readonly id: string;
  readonly esito: Esito;
}

/** `da` = istante in cui la fase (o la carta) e' comparsa: serve a ignorare i tocchi accidentali. */
export type Fase =
  | { readonly tipo: "pronti"; readonly da: number }
  | { readonly tipo: "conto"; readonly fine: number }
  | {
      readonly tipo: "turno";
      readonly carta: string;
      readonly da: number;
      readonly fine: number;
      readonly giocate: readonly CartaGiocata[];
    }
  | {
      readonly tipo: "pausa";
      readonly carta: string;
      readonly residuo: number;
      readonly giocate: readonly CartaGiocata[];
    }
  | {
      readonly tipo: "riepilogo";
      readonly da: number;
      readonly giocate: readonly CartaGiocata[];
      /** Carta in corso allo scadere: vale 0 (D3). */
      readonly scaduta: string;
    }
  | { readonly tipo: "fine" };

export interface Partita {
  readonly config: Configurazione;
  /** Punti dei giri normali, per squadra. */
  readonly punteggi: readonly number[];
  /** Punti di ogni spareggio, per squadra; `null` = non partecipa (D1). */
  readonly spareggi: readonly (readonly (number | null)[])[];
  /** Giro normale in corso, da 1. */
  readonly giro: number;
  /** Posizione nel giro: indice in `squadreInGioco`. */
  readonly posizione: number;
  readonly fase: Fase;
}

/** Partita piu' gli id delle carte gia' viste, che sopravvivono alle partite (CA-20). */
export interface Sessione {
  readonly partita: Partita;
  readonly usate: readonly string[];
}
