import type { Opzioni } from "../bigliettini/modelli";
import { residuoMs } from "../bigliettini/partita";
import type { Casuale } from "../gioco/casuale";
import type { Orologio } from "../gioco/partita";
import type { ArchivioStanza } from "./archivio";
import { generaCodice } from "./codice";
import type { MessaggioGuest } from "./contratto";
import {
  aggiorna,
  comanda,
  connessioneCaduta,
  CONNESSIONE_HOST,
  creaStanza,
  gestisci,
  sospendi,
  vistaDi,
  type Comando,
  type Risultato,
  type Stanza,
} from "./stanza";
import { BATTITO_MS, SALTO_MS, SILENZIO_MS, type Ascolto, type Telefono } from "./telefono";
import { ErroreRete, type GuastoRete, type Rete, type TrasportoHost } from "./trasporto";

const PASSO_MS = 200;
const RIPROVA_MS = 3_000;
const TENTATIVI_CODICE = 5;

export interface DipendenzeHost {
  rete: Rete;
  orologio: Orologio;
  casuale: Casuale;
  archivio: ArchivioStanza;
}

const guastoDi = (e: unknown): GuastoRete => (e instanceof ErroreRete ? e.guasto : "broker");

/** Il telefono che tiene la stanza: applica le regole, manda le viste, salva a ogni cambiamento. */
export class Host implements Telefono {
  readonly #d: DipendenzeHost;
  readonly #ascolto: Ascolto;
  #stanza: Stanza | null = null;
  #trasporto: TrasportoHost | null = null;
  #vivo = true;
  #passo: ReturnType<typeof setInterval> | null = null;
  #riprova: ReturnType<typeof setTimeout> | null = null;
  #ultimoPasso = 0;
  #ultimoBattito = 0;
  /** Ultima volta che ogni connessione si e' fatta sentire. */
  readonly #sentito = new Map<string, number>();

  constructor(d: DipendenzeHost, ascolto: Ascolto) {
    this.#d = d;
    this.#ascolto = ascolto;
  }

  async crea(nome: string, opzioni: Opzioni): Promise<void> {
    this.#ascolto.collegamento("connessione");
    let guasto: GuastoRete = "broker";
    for (let i = 0; i < TENTATIVI_CODICE; i++) {
      const codice = generaCodice(this.#d.casuale);
      try {
        const trasporto = await this.#apri(codice);
        if (trasporto === null) return;
        this.#avvia(creaStanza(codice, nome, opzioni, this.#d.casuale), trasporto);
        return;
      } catch (e) {
        guasto = guastoDi(e);
        if (guasto !== "codice-occupato") break;
      }
    }
    if (this.#vivo) this.#ascolto.fallito(guasto);
  }

  /** Riapre la stanza salvata con lo stesso codice, riprovando finche' serve (CA-44). */
  async riprendi(): Promise<void> {
    // si rilegge a ogni tentativo: un'altra scheda puo' averla fatta avanzare, o chiusa
    const salvata = this.#d.archivio.leggiStanza();
    if (salvata === null) {
      this.ferma();
      return this.#ascolto.chiusa("chiusa");
    }
    this.#ascolto.collegamento("riapertura");
    try {
      const trasporto = await this.#apri(salvata.codice);
      if (trasporto === null) return;
      const stanza = this.#d.archivio.leggiStanza() ?? salvata;
      this.#avvia({ ...stanza, connessioni: { [CONNESSIONE_HOST]: stanza.host } }, trasporto);
    } catch {
      // codice ancora occupato dalla vecchia pagina, o rete assente
      if (this.#vivo) this.#riprova = setTimeout(() => void this.riprendi(), RIPROVA_MS);
    }
  }

  async #apri(codice: string): Promise<TrasportoHost | null> {
    const trasporto = await this.#d.rete.apri(codice, {
      messaggio: (conn, grezzo) => {
        if (this.#stanza === null) return;
        this.#sentito.set(conn, this.#d.orologio());
        this.#applica(gestisci(this.#stanza, conn, grezzo, this.#contesto()));
      },
      caduta: (conn) => this.#cade(conn),
    });
    if (this.#vivo) return trasporto;
    trasporto.chiudi(); // annullato nell'attesa
    return null;
  }

  #avvia(stanza: Stanza, trasporto: TrasportoHost): void {
    this.#trasporto = trasporto;
    this.#stanza = stanza;
    this.#ultimoPasso = this.#ultimoBattito = this.#d.orologio();
    this.#passo = setInterval(() => this.#batti(), PASSO_MS);
    this.#salva();
    this.#ascolto.collegamento("attivo");
    this.#mostra();
  }

  #contesto() {
    return { ora: this.#d.orologio(), casuale: this.#d.casuale };
  }

  invia(m: MessaggioGuest): void {
    if (this.#stanza) this.#applica(gestisci(this.#stanza, CONNESSIONE_HOST, m, this.#contesto()));
  }

  comanda(c: Comando): void {
    if (this.#stanza) this.#applica(comanda(this.#stanza, c, this.#contesto()));
  }

  #applica(r: Risultato): void {
    const cambiata = r.stanza !== this.#stanza;
    this.#stanza = r.stanza;
    // prima si salva: se la pagina muore qui, nessuno ha visto uno stato poi perso
    if (cambiata) this.#salva();
    for (const { a, messaggio } of r.uscita) {
      if (a !== CONNESSIONE_HOST) this.#trasporto?.invia(a, messaggio);
      else if (messaggio.tipo === "stato") this.#ascolto.vista(messaggio.vista);
      else if (messaggio.tipo === "consegnaRifiutata") this.#ascolto.consegnaRifiutata(messaggio.errori);
    }
    for (const conn of r.scollega) {
      this.#sentito.delete(conn);
      this.#trasporto?.scollega(conn);
    }
  }

  #cade(conn: string): void {
    this.#sentito.delete(conn);
    if (this.#stanza) this.#applica(connessioneCaduta(this.#stanza, conn, this.#d.orologio()));
  }

  #batti(): void {
    if (this.#stanza === null) return;
    const ora = this.#d.orologio();
    if (ora - this.#ultimoPasso > SALTO_MS) for (const c of this.#sentito.keys()) this.#sentito.set(c, ora);
    this.#ultimoPasso = ora;
    this.#applica(aggiorna(this.#stanza, ora));
    if (ora - this.#ultimoBattito < BATTITO_MS) return;
    this.#ultimoBattito = ora;

    for (const [conn, quando] of [...this.#sentito]) {
      if (ora - quando <= SILENZIO_MS) continue;
      this.#trasporto?.scollega(conn);
      this.#cade(conn);
    }
    const p = this.#stanza.partita;
    const battito = { tipo: "battito", turno: p?.turno ?? 0, residuoMs: p ? Math.ceil(residuoMs(p, ora)) : 0 } as const;
    for (const conn of Object.keys(this.#stanza.connessioni)) {
      if (conn !== CONNESSIONE_HOST) this.#trasporto?.invia(conn, battito);
    }
    this.#ascolto.tempo(battito.turno, battito.residuoMs);
    if (p?.fase.tipo === "turno") this.#salva(); // un arresto improvviso perde al massimo un secondo
  }

  #mostra(): void {
    if (this.#stanza) this.#ascolto.vista(vistaDi(this.#stanza, this.#stanza.host, this.#d.orologio()));
  }

  #salva(): void {
    if (this.#stanza) this.#d.archivio.salvaStanza(this.#stanza, this.#d.orologio());
  }

  risveglia(): void {
    this.#mostra();
  }

  sospendi(): void {
    if (this.#stanza) this.#applica(sospendi(this.#stanza, this.#d.orologio()));
  }

  esci(): void {
    if (this.#stanza) {
      for (const conn of Object.keys(this.#stanza.connessioni)) {
        if (conn !== CONNESSIONE_HOST) this.#trasporto?.invia(conn, { tipo: "chiusa", motivo: "chiusa" });
      }
    }
    this.ferma();
    this.#d.archivio.cancellaStanza();
  }

  dimentica(): void {
    this.esci();
  }

  ferma(): void {
    this.#vivo = false;
    if (this.#passo !== null) clearInterval(this.#passo);
    if (this.#riprova !== null) clearTimeout(this.#riprova);
    this.#trasporto?.chiudi();
    this.#trasporto = null;
    this.#stanza = null;
  }
}
