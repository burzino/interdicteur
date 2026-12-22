// Lettura controllata di dati non fidati: salvataggi e messaggi di rete. Un dato fuori formato lancia FormatoErrato.
import type { ArchivioStorage } from "./archivio";

export type Oggetto = Record<string, unknown>;

export class FormatoErrato extends Error {}

export function pretendi(condizione: boolean): asserts condizione {
  if (!condizione) throw new FormatoErrato();
}
export function oggetto(v: unknown): Oggetto {
  pretendi(typeof v === "object" && v !== null && !Array.isArray(v));
  return v as Oggetto;
}
export function lista<T>(v: unknown, elemento: (x: unknown) => T, massimo = Infinity): T[] {
  pretendi(Array.isArray(v) && v.length <= massimo);
  return v.map((x) => elemento(x)); // non `map(elemento)`: l'indice diventerebbe il secondo parametro
}
export function intero(v: unknown, min = -Infinity, max = Infinity): number {
  pretendi(typeof v === "number" && Number.isInteger(v) && v >= min && v <= max);
  return v;
}
export function stringa(v: unknown, massimo = Infinity): string {
  pretendi(typeof v === "string" && v.length <= massimo);
  return v;
}
export function booleano(v: unknown): boolean {
  pretendi(typeof v === "boolean");
  return v;
}
export function unoDi<T>(valori: readonly T[], v: unknown): T {
  const trovato = valori.find((x) => x === v);
  pretendi(trovato !== undefined);
  return trovato;
}
export function oNull<T>(v: unknown, lettore: (x: unknown) => T): T | null {
  return v === null ? null : lettore(v);
}

/** Dato assente o guasto -> predefinito. */
export function leggiJson<T>(storage: ArchivioStorage, chiave: string, lettore: (v: unknown) => T, predefinito: T): T {
  try {
    const grezzo = storage.getItem(chiave);
    return grezzo === null ? predefinito : lettore(JSON.parse(grezzo));
  } catch {
    return predefinito;
  }
}
export function scriviJson(storage: ArchivioStorage, chiave: string, valore: unknown): void {
  try {
    storage.setItem(chiave, JSON.stringify(valore));
  } catch {
    // quota piena, navigazione privata: si gioca senza salvataggio
  }
}
export function rimuovi(storage: ArchivioStorage, chiave: string): void {
  try {
    storage.removeItem(chiave);
  } catch {
    // ignorato
  }
}
