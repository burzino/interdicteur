import { interoCasuale, type Casuale } from "../gioco/casuale";

/** Senza 0, O, 1, I, L: si leggono e si dettano senza equivoci. */
export const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const LUNGHEZZA_CODICE = 6;

const estrai = (casuale: Casuale, n: number) =>
  Array.from({ length: n }, () => ALFABETO[interoCasuale(casuale, ALFABETO.length)]).join("");

export const generaCodice = (casuale: Casuale) => estrai(casuale, LUNGHEZZA_CODICE);
export const generaToken = (casuale: Casuale) => estrai(casuale, 20);

/** Da quello che si digita o si incolla ai soli caratteri ammessi, al massimo 6. */
export function normalizzaCodice(s: string): string {
  return [...s.toUpperCase()].filter((c) => ALFABETO.includes(c)).slice(0, LUNGHEZZA_CODICE).join("");
}
export function codiceValido(s: string): boolean {
  return s.length === LUNGHEZZA_CODICE && normalizzaCodice(s) === s;
}

/** Per codici e token: imprevedibile, a differenza di Math.random. */
export const casualeSicuro: Casuale = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
