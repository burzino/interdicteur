import { MAX_NOME, MAX_SQUADRE, MIN_SQUADRE, type Configurazione } from "./modelli";

/** Senza maiuscole, accenti e spazi superflui: confronto tra nomi e tra parole. */
export function normalizza(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function nomePredefinito(indice: number): string {
  return `Squadra ${indice + 1}`;
}

export function configurazioneDefault(categorie: readonly string[]): Configurazione {
  return {
    squadre: [nomePredefinito(0), nomePredefinito(1)],
    durata: 60,
    giri: 4,
    passa: 3,
    penalita: true,
    categorie: [...categorie],
  };
}

/** Nomi ripuliti: vuoti -> "Squadra n" (D8). */
export function nomiEffettivi(squadre: readonly string[]): string[] {
  return squadre.map((s, i) => s.trim().replace(/\s+/g, " ").slice(0, MAX_NOME).trim() || nomePredefinito(i));
}

/** Indici delle squadre il cui nome e' gia' usato da una squadra precedente. */
export function nomiDoppi(squadre: readonly string[]): number[] {
  const nomi = nomiEffettivi(squadre).map(normalizza);
  return nomi.flatMap((n, i) => (nomi.indexOf(n) < i ? [i] : []));
}

export type ErroreConfigurazione = "numero-squadre" | "nomi-doppi" | "nessuna-categoria";

export function erroreConfigurazione(c: Configurazione): ErroreConfigurazione | null {
  if (c.squadre.length < MIN_SQUADRE || c.squadre.length > MAX_SQUADRE) return "numero-squadre";
  if (nomiDoppi(c.squadre).length > 0) return "nomi-doppi";
  if (c.categorie.length === 0) return "nessuna-categoria";
  return null;
}
