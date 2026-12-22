import { normalizzaCodice } from "../rete/codice";
import type { StatoApp } from "./stato.svelte";

const ROTTE = ["home", "configurazione", "partita", "bigliettini", "come-si-gioca", "impostazioni"] as const;
export type Rotta = (typeof ROTTE)[number];

function daHash(): { rotta: Rotta; codice: string } {
  const [nome, codice = ""] = window.location.hash.replace(/^#\/?/, "").split("/");
  const rotta = ROTTE.find((r) => r === nome) ?? "home";
  return { rotta, codice: rotta === "bigliettini" ? normalizzaCodice(codice) : "" };
}

/**
 * Cronologia a due livelli: 0 = Home, 1 = una qualunque altra schermata. "Indietro" porta sempre
 * alla Home e, da una partita in corso, chiede prima conferma (CA-24).
 */
export class Rotte {
  corrente = $state<Rotta>("home");
  /** Codice della stanza, `#/bigliettini/ABC234`: arriva dal link d'invito e fa rientrare dopo un ricaricamento. */
  codice = $state("");
  /** Se restituisce `true`, "Indietro" resta sulla schermata: ci pensa lei (es. chiede conferma). */
  guardia: (() => boolean) | null = null;
  readonly #stato: StatoApp;
  #ritornoVoluto = false;

  constructor(stato: StatoApp) {
    this.#stato = stato;
  }

  avvia(): () => void {
    this.#leggi();
    if (this.corrente === "home") this.#sostituisci(0);
    else if (this.#livello() !== 1) {
      history.replaceState({ livello: 0 }, "", "#/");
      this.#aggiungi();
    }
    const ascolta = () => this.#allaNavigazione();
    window.addEventListener("popstate", ascolta);
    return () => window.removeEventListener("popstate", ascolta);
  }

  vai(r: Rotta, codice = ""): void {
    if (r === "home") return this.vaiAllaHome();
    this.corrente = r;
    this.codice = codice;
    if (this.#livello() === 1) this.#sostituisci(1);
    else this.#aggiungi();
  }

  vaiAllaHome(): void {
    this.corrente = "home";
    this.codice = "";
    if (this.#livello() === 1) {
      this.#ritornoVoluto = true;
      history.back();
    } else this.#sostituisci(0);
  }

  /** Aggiorna l'indirizzo senza cambiare schermata. */
  impostaCodice(codice: string): void {
    if (this.corrente !== "bigliettini" || this.codice === codice) return;
    this.codice = codice;
    this.#sostituisci(1);
  }

  /** Link d'invito alla stanza. */
  static invito(codice: string): string {
    return `${window.location.origin}${window.location.pathname}#/bigliettini/${codice}`;
  }

  #livello(): unknown {
    return (history.state as { livello?: unknown } | null)?.livello;
  }

  #hash(): string {
    if (this.corrente === "home") return "#/";
    return `#/${this.corrente}${this.codice ? `/${this.codice}` : ""}`;
  }
  #sostituisci(livello: 0 | 1): void {
    history.replaceState({ livello }, "", this.#hash());
  }
  #aggiungi(): void {
    history.pushState({ livello: 1 }, "", this.#hash());
  }

  #leggi(): void {
    const { rotta, codice } = daHash();
    // senza partita la schermata di gioco non ha senso
    this.corrente = rotta === "partita" && this.#stato.partita === null ? "home" : rotta;
    this.codice = codice;
  }

  #allaNavigazione(): void {
    if (this.#ritornoVoluto) {
      this.#ritornoVoluto = false;
      this.#sostituisci(0);
      return;
    }
    if (this.corrente === "partita" && this.#stato.inCorso) {
      this.#aggiungi();
      this.#stato.richiediUscita();
      return;
    }
    if (this.guardia?.()) {
      this.#aggiungi();
      return;
    }
    this.#leggi();
    this.#sostituisci(this.corrente === "home" ? 0 : 1);
  }
}
