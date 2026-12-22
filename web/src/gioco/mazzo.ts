import { interoCasuale, type Casuale } from "./casuale";
import type { Carta } from "./modelli";

export interface Pescata {
  readonly id: string;
  readonly usate: readonly string[];
}

/**
 * Pesca una carta mai vista tra le categorie scelte (CA-20). Se sono finite le rimescola,
 * lasciando fuori quelle del turno in corso (D9) finche' ce ne sono altre.
 */
export function pesca(
  carte: readonly Carta[],
  categorie: readonly string[],
  usate: readonly string[],
  delTurno: readonly string[],
  casuale: Casuale,
): Pescata {
  const mazzo = carte.filter((c) => categorie.includes(c.categoria)).map((c) => c.id);
  if (mazzo.length === 0) throw new Error("Nessuna carta nelle categorie scelte");

  let viste = usate;
  const visteOra = new Set(usate);
  let libere = mazzo.filter((id) => !visteOra.has(id));
  if (libere.length === 0) {
    const nelMazzo = new Set(mazzo);
    const recenti = new Set(delTurno);
    libere = mazzo.filter((id) => !recenti.has(id));
    let tenute = recenti;
    if (libere.length === 0) {
      // turno piu' lungo del mazzo: basta non ripetere l'ultima carta
      const ultima = delTurno.at(-1);
      libere = mazzo.length > 1 ? mazzo.filter((id) => id !== ultima) : mazzo;
      tenute = new Set(mazzo.length > 1 && ultima !== undefined ? [ultima] : []);
    }
    viste = usate.filter((id) => !nelMazzo.has(id) || tenute.has(id));
  }
  const id = libere[interoCasuale(casuale, libere.length)];
  return { id, usate: [...viste, id] };
}

/** Quante carte delle categorie scelte non sono ancora uscite. */
export function carteRimaste(
  carte: readonly Carta[],
  categorie: readonly string[],
  usate: readonly string[],
): { rimaste: number; totali: number } {
  const viste = new Set(usate);
  const mazzo = carte.filter((c) => categorie.includes(c.categoria));
  return { rimaste: mazzo.filter((c) => !viste.has(c.id)).length, totali: mazzo.length };
}
