import type { Archivio, Aspetto } from "../data/archivio";
import { CARTE } from "../data/carte";
import type { Casuale } from "../gioco/casuale";
import type { Configurazione, Esito, Partita, Sessione } from "../gioco/modelli";
import { creaMotore, residuoMs, SECONDI_AVVISO, secondi, type Motore, type Orologio } from "../gioco/partita";
import type { Effetti } from "./effetti";

/** Ogni quanto si ridisegna il tempo. Non incide sulla precisione: conta l'istante di fine (CA-06). */
const INTERVALLO_MS = 100;

export interface DipendenzeStato {
  archivio: Archivio;
  orologio: Orologio;
  casuale: Casuale;
  effetti: Effetti;
}

/** Unica fonte di stato dell'interfaccia: collega motore, archivio, tempo ed effetti. Nessuna regola qui. */
export class StatoApp {
  partita = $state.raw<Partita | null>(null);
  usate = $state.raw<readonly string[]>([]);
  config = $state.raw<Configurazione>() as Configurazione;
  aspetto = $state.raw<Aspetto>() as Aspetto;
  /** Istante dell'ultimo aggiornamento, per ricalcolare il residuo. */
  ora = $state(0);
  chiediUscita = $state(false);

  readonly #d: DipendenzeStato;
  readonly #motore: Motore;
  #timer: ReturnType<typeof setInterval> | null = null;
  #ultimoSecondo = Infinity;

  constructor(d: DipendenzeStato) {
    this.#d = d;
    this.#motore = creaMotore({ orologio: d.orologio, casuale: d.casuale, carte: CARTE });
    this.config = d.archivio.leggiConfigurazione();
    this.aspetto = d.archivio.leggiAspetto();
    this.partita = d.archivio.leggiPartita();
    this.usate = d.archivio.leggiUsate();
    this.ora = d.orologio();
  }

  /** C'e' una partita da riprendere (CA-24). */
  get inCorso(): boolean {
    return this.partita !== null && this.partita.fase.tipo !== "fine";
  }

  get secondiRimasti(): number {
    return this.partita ? secondi(residuoMs(this.partita.fase, this.ora)) : 0;
  }

  /** Frazione del turno ancora da giocare, da 1 a 0. */
  get frazioneRimasta(): number {
    if (!this.partita) return 0;
    return residuoMs(this.partita.fase, this.ora) / (this.partita.config.durata * 1000);
  }

  nuovaPartita(config: Configurazione): void {
    this.config = config;
    this.#d.archivio.salvaConfigurazione(config);
    this.#imposta(this.#motore.nuova(config, this.usate));
  }

  inizia(): void {
    this.#d.effetti.sblocca();
    this.#applica(this.#motore.inizia);
  }
  riprendi(): void {
    this.#d.effetti.sblocca();
    this.#applica(this.#motore.riprendi);
  }
  pausa(): void {
    this.#applica(this.#motore.pausa);
  }
  segna(esito: Esito): void {
    this.#applica((s) => this.#motore.segna(s, esito));
  }
  correggi(indice: number, esito: Esito): void {
    this.#applica((s) => this.#motore.correggi(s, indice, esito));
  }
  conferma(): void {
    this.#applica(this.#motore.conferma);
  }
  rivincita(): void {
    this.#applica(this.#motore.rivincita);
  }

  /** Il turno si ferma mentre si decide se uscire. */
  richiediUscita(): void {
    this.pausa();
    this.chiediUscita = true;
  }

  cambiaAspetto(modifica: Partial<Aspetto>): void {
    this.aspetto = { ...this.aspetto, ...modifica };
    this.#d.archivio.salvaAspetto(this.aspetto);
  }

  #applica(azione: (s: Sessione) => Sessione): void {
    if (this.partita === null) return;
    const prima: Sessione = { partita: this.partita, usate: this.usate };
    const dopo = azione(prima);
    if (dopo !== prima) this.#imposta(dopo);
  }

  #imposta(s: Sessione): void {
    const eraTurno = this.partita?.fase.tipo === "turno";
    this.partita = s.partita;
    this.ora = this.#d.orologio();
    const tipo = s.partita.fase.tipo;
    if (this.usate !== s.usate) {
      this.usate = s.usate;
      this.#d.archivio.salvaUsate(s.usate);
    }
    this.#salva();
    if (eraTurno && tipo === "riepilogo") this.#d.effetti.scaduto(this.aspetto.suoni, this.aspetto.vibrazione);
    if (tipo !== "turno") this.#ultimoSecondo = Infinity;
    this.#regolaTimer(tipo === "turno" || tipo === "conto");
  }

  #salva(): void {
    if (this.partita) this.#d.archivio.salvaPartita(this.partita, this.#d.orologio());
  }

  #regolaTimer(acceso: boolean): void {
    if (acceso && this.#timer === null) {
      this.#timer = setInterval(() => this.#battito(), INTERVALLO_MS);
    } else if (!acceso && this.#timer !== null) {
      clearInterval(this.#timer);
      this.#timer = null;
    }
  }

  #battito(): void {
    this.ora = this.#d.orologio();
    this.#applica(this.#motore.aggiorna);
    if (this.partita?.fase.tipo !== "turno") return;
    const s = this.secondiRimasti;
    if (s >= this.#ultimoSecondo) return;
    this.#ultimoSecondo = s;
    this.#salva(); // un arresto improvviso perde al massimo un secondo (CA-12)
    if (s <= SECONDI_AVVISO) this.#d.effetti.avviso(this.aspetto.suoni, this.aspetto.vibrazione);
  }
}
