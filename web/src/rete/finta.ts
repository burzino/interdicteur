// Rete finta per i test: stessa interfaccia di quella vera, tutto in memoria, con guasti a comando.
import { ErroreRete, type AscoltoHost, type AscoltoOspite, type GuastoRete, type Rete } from "./trasporto";

interface Filo {
  id: string;
  codice: string;
  host: AscoltoHost;
  ospite: AscoltoOspite;
  vivo: boolean;
}

export interface Traccia {
  verso: "host" | "ospite";
  /** Connessione. */
  filo: string;
  messaggio: Record<string, unknown>;
}

export class ReteFinta implements Rete {
  supportata = true;
  /** Tutto cio' che e' passato sulla rete, nella forma serializzata. */
  readonly traccia: Traccia[] = [];
  /** Se impostato, ogni nuovo collegamento fallisce cosi'. */
  guasto: GuastoRete | null = null;
  readonly #stanze = new Map<string, AscoltoHost>();
  readonly fili: Filo[] = [];

  async apri(codice: string, ascolto: AscoltoHost) {
    if (this.guasto) throw new ErroreRete(this.guasto);
    if (this.#stanze.has(codice)) throw new ErroreRete("codice-occupato");
    this.#stanze.set(codice, ascolto);
    return {
      invia: (id: string, m: unknown) => this.#passa(this.fili.find((f) => f.id === id), "ospite", m),
      scollega: (id: string) => this.taglia(id),
      chiudi: () => this.spegniHost(codice),
    };
  }

  async collega(codice: string, ascolto: AscoltoOspite) {
    if (this.guasto) throw new ErroreRete(this.guasto);
    const host = this.#stanze.get(codice);
    if (!host) throw new ErroreRete("codice-inesistente");
    const filo: Filo = { id: `c${this.fili.length + 1}`, codice, host, ospite: ascolto, vivo: true };
    this.fili.push(filo);
    return {
      invia: (m: unknown) => this.#passa(filo, "host", m),
      chiudi: () => this.taglia(filo.id),
    };
  }

  #passa(filo: Filo | undefined, verso: Traccia["verso"], m: unknown): void {
    if (!filo?.vivo) return;
    const testo = JSON.stringify(m);
    this.traccia.push({ verso, filo: filo.id, messaggio: JSON.parse(testo) });
    queueMicrotask(() => {
      if (verso === "host") filo.host.messaggio(filo.id, JSON.parse(testo));
      else filo.ospite.messaggio(JSON.parse(testo));
    });
  }

  /** Chiude un filo avvisando le due parti (dopo i messaggi gia' partiti). */
  taglia(id: string): void {
    const filo = this.fili.find((f) => f.id === id);
    if (!filo?.vivo) return;
    filo.vivo = false;
    queueMicrotask(() => {
      filo.host.caduta(id);
      filo.ospite.caduta();
    });
  }
  /** Il filo muore senza che nessuno riceva la chiusura, come un telefono che si blocca. */
  ammutolisci(id: string): void {
    const filo = this.fili.find((f) => f.id === id);
    if (filo) filo.vivo = false;
  }
  spegniHost(codice: string): void {
    this.#stanze.delete(codice);
    for (const f of this.fili) if (f.codice === codice) this.taglia(f.id);
  }
}
