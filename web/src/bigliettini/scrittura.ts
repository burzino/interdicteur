import { normalizza } from "../gioco/configurazione";
import { MAX_TESTO } from "./modelli";

export type MotivoTesto = "vuoto" | "lungo" | "presente";

export interface ErroreTesto {
  readonly indice: number;
  readonly motivo: MotivoTesto;
}

/** Spazi ripuliti; via i caratteri di controllo e quelli che invertono la scrittura. */
export function ripulisci(testo: string): string {
  return testo
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ")
    .replace(/[\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Chiave di confronto: senza maiuscole, accenti, spazi superflui e caratteri invisibili. */
const chiaveDi = (testo: string) => normalizza(ripulisci(testo).replace(/\p{Cf}/gu, ""));

/** Controlla una consegna rispetto ai bigliettini gia' nella stanza (CA-29). */
export function erroriConsegna(testi: readonly string[], giaPresenti: readonly string[]): ErroreTesto[] {
  const visti = new Set(giaPresenti.map(chiaveDi));
  return testi.map(ripulisci).flatMap((testo, indice): ErroreTesto[] => {
    const chiave = chiaveDi(testo);
    if (chiave === "") return [{ indice, motivo: "vuoto" }];
    if ([...testo].length > MAX_TESTO) return [{ indice, motivo: "lungo" }];
    if (visti.has(chiave)) return [{ indice, motivo: "presente" }];
    visti.add(chiave);
    return [];
  });
}
