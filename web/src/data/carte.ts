import dati from "./carte.json";
import type { Carta } from "../gioco/modelli";

export interface Categoria {
  readonly id: string;
  readonly nome: string;
}

export const VERSIONE_CARTE: number = dati.versione;
export const CATEGORIE: readonly Categoria[] = dati.categorie;
export const CARTE: readonly Carta[] = dati.carte;
export const ID_CATEGORIE: readonly string[] = CATEGORIE.map((c) => c.id);

const perId = new Map(CARTE.map((c) => [c.id, c]));

export function carta(id: string): Carta {
  const c = perId.get(id);
  if (!c) throw new Error(`Carta sconosciuta: ${id}`);
  return c;
}

export function esisteCarta(id: string): boolean {
  return perId.has(id);
}
