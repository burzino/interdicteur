import { OPZIONI_DEFAULT, type Opzioni } from "../bigliettini/modelli";
import type { ErroreTesto } from "../bigliettini/scrittura";
import type { Casuale } from "../gioco/casuale";
import { SECONDI_AVVISO, secondi, type Orologio } from "../gioco/partita";
import type { ArchivioStanza } from "../rete/archivio";
import type { MessaggioGuest, MotivoChiusura, MotivoRifiuto, Vista } from "../rete/contratto";
import { Host } from "../rete/host";
import { Ospite } from "../rete/ospite";
import type { Comando } from "../rete/stanza";
import type { Ascolto, StatoCollegamento, Telefono } from "../rete/telefono";
import type { GuastoRete, Rete } from "../rete/trasporto";
import type { Effetti } from "./effetti";

const INTERVALLO_MS = 100;

/** Perche' si e' tornati al modulo d'ingresso. */
export type Avviso = GuastoRete | MotivoRifiuto | MotivoChiusura;

export interface DipendenzeStanza {
  rete: Rete;
  archivio: ArchivioStanza;
  orologio: Orologio;
  /** Orologio che non torna mai indietro, solo per mostrare il tempo tra un battito e l'altro. */
  cronometro: Orologio;
  casuale: Casuale;
  effetti: Effetti;
  avvisi: () => { suoni: boolean; vibrazione: boolean };
  /** Codice della stanza in cui si e', vuoto se si e' fuori. */
  onCodice: (codice: string) => void;
}

/** Stato dell'interfaccia di Bigliettini: riceve la propria vista, manda intenzioni. Nessuna regola qui. */
export class StatoStanza {
  collegamento = $state<StatoCollegamento | null>(null);
  vista = $state.raw<Vista | null>(null);
  #avviso = $state<Avviso | null>(null);
  erroriConsegna = $state.raw<readonly ErroreTesto[]>([]);
  chiediUscita = $state(false);
  sonoHost = $state(false);
  /** Millisecondi rimasti nel turno, stimati tra un battito e l'altro. */
  residuo = $state(0);

  /** Quelle dell'ultima stanza creata: se la creazione fallisce non si riscelgono. */
  opzioni: Opzioni = OPZIONI_DEFAULT;

  readonly #d: DipendenzeStanza;
  #telefono: Telefono | null = null;
  #scadenza = 0;
  #timer: ReturnType<typeof setInterval> | null = null;
  #ultimoSecondo = Infinity;

  constructor(d: DipendenzeStanza) {
    this.#d = d;
  }

  get archivio(): ArchivioStanza {
    return this.#d.archivio;
  }
  get supportata(): boolean {
    return this.#d.rete.supportata;
  }
  get avviso(): Avviso | null {
    return this.supportata ? this.#avviso : "non-supportato";
  }
  get attivo(): boolean {
    return this.#telefono !== null;
  }
  get secondi(): number {
    return secondi(this.residuo);
  }
  get frazione(): number {
    return this.vista ? this.residuo / (this.vista.opzioni.durata * 1000) : 0;
  }
  get suggerisco(): boolean {
    return this.vista !== null && this.vista.partita?.suggeritore === this.vista.io;
  }
  nomeDi(id: string): string {
    return this.vista?.giocatori.find((g) => g.id === id)?.nome ?? "";
  }

  // ---- Ingresso ----

  /** Se il codice e' quello di una stanza salvata, ci rientra. */
  apri(codice: string): void {
    if (this.attivo || codice === "" || !this.supportata) return;
    if (this.#d.archivio.leggiStanza()?.codice === codice) {
      void this.#nuovoHost().riprendi();
      return;
    }
    const sessione = this.#d.archivio.leggiOspite();
    if (sessione?.codice === codice) void this.#nuovoOspite().riprendi(sessione, this.#d.archivio.leggiNome());
  }
  crea(nome: string, opzioni: Opzioni): void {
    if (!this.supportata) return;
    this.#d.archivio.salvaNome(nome);
    this.opzioni = opzioni;
    void this.#nuovoHost().crea(nome, opzioni);
    this.#d.onCodice("");
  }
  unisciti(codice: string, nome: string): void {
    if (!this.supportata) return;
    this.#d.archivio.salvaNome(nome);
    void this.#nuovoOspite().unisciti(codice, nome);
    // subito nell'indirizzo: se l'ingresso fallisce, il modulo lo ritrova da correggere
    this.#d.onCodice(codice);
  }

  /** L'avviso vale finche' si resta nel modulo d'ingresso. */
  scordaAvviso(): void {
    this.#avviso = null;
  }

  #nuovoHost(): Host {
    this.sonoHost = true;
    const host = new Host(this.#d, this.#ascolto());
    this.#telefono = host;
    return host;
  }
  #nuovoOspite(): Ospite {
    this.sonoHost = false;
    const ospite = new Ospite(this.#d, this.#ascolto());
    this.#telefono = ospite;
    return ospite;
  }

  #ascolto(): Ascolto {
    this.#avviso = null;
    this.erroriConsegna = [];
    return {
      collegamento: (s) => (this.collegamento = s),
      vista: (v) => this.#ricevi(v),
      tempo: (turno, ms) => {
        if (this.vista?.partita?.turno === turno && this.vista.partita.fase === "turno") this.#sincronizza(ms);
      },
      consegnaRifiutata: (errori) => (this.erroriConsegna = errori),
      fallito: (e) => {
        this.#azzera();
        this.#avviso = e;
      },
      chiusa: (m) => {
        this.#azzera();
        this.#avviso = m;
        if (m !== "non-in-stanza") this.#d.onCodice("");
      },
    };
  }

  // ---- In stanza ----

  invia(m: MessaggioGuest): void {
    if (m.tipo === "inizia" || m.tipo === "riprendi") this.#d.effetti.sblocca();
    if (m.tipo === "consegna") this.erroriConsegna = [];
    this.#telefono?.invia(m);
  }
  comanda(c: Comando): void {
    if (this.#telefono instanceof Host) this.#telefono.comanda(c);
  }
  risveglia(): void {
    this.#telefono?.risveglia();
  }
  sospendi(): void {
    this.#telefono?.sospendi();
  }

  /** Esce dalla stanza; se e' l'host, la chiude per tutti (D19). */
  esci(): void {
    this.#telefono?.esci();
    this.#azzera();
  }
  /** Torna alla Home senza rinunciare al posto. */
  lascia(): void {
    this.#telefono?.ferma();
    this.#azzera();
  }
  /** Rinuncia al posto anche se l'host non risponde. */
  dimentica(): void {
    this.#telefono?.dimentica();
    this.#azzera();
  }

  #azzera(): void {
    this.#telefono = null;
    this.vista = null;
    this.collegamento = null;
    this.chiediUscita = false;
    this.#regolaTimer(false);
  }

  #ricevi(v: Vista): void {
    const prima = this.vista;
    this.vista = v;
    if (prima?.codice !== v.codice) this.#d.onCodice(v.codice);
    if (v.miei !== null) this.erroriConsegna = [];
    // iniziata la partita la bozza non serve piu': la rivincita vuole bigliettini nuovi (CA-37)
    if (v.fase === "partita" && prima?.fase !== "partita") this.#d.archivio.cancellaBozza();

    const p = v.partita;
    this.#sincronizza(p?.residuoMs ?? 0);
    if (prima?.partita?.mano && p?.riepilogo && p.riepilogo.scaduto !== null) {
      const { suoni, vibrazione } = this.#d.avvisi();
      this.#d.effetti.scaduto(suoni, vibrazione);
    }
    if (p?.fase !== "turno") this.#ultimoSecondo = Infinity;
    this.#regolaTimer(p?.fase === "turno");
  }

  #sincronizza(ms: number): void {
    this.#scadenza = this.#d.cronometro() + ms;
    this.residuo = ms;
  }

  #regolaTimer(acceso: boolean): void {
    if (acceso && this.#timer === null) this.#timer = setInterval(() => this.#batti(), INTERVALLO_MS);
    else if (!acceso && this.#timer !== null) {
      clearInterval(this.#timer);
      this.#timer = null;
    }
  }

  #batti(): void {
    this.residuo = Math.max(0, this.#scadenza - this.#d.cronometro());
    const s = this.secondi;
    if (s >= this.#ultimoSecondo) return;
    this.#ultimoSecondo = s;
    // solo sul telefono di chi suggerisce (D21)
    if (this.vista?.partita?.mano && s > 0 && s <= SECONDI_AVVISO) {
      const { suoni, vibrazione } = this.#d.avvisi();
      this.#d.effetti.avviso(suoni, vibrazione);
    }
  }
}
