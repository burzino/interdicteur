import type { Orologio } from "../gioco/partita";
import type { ArchivioStanza, SessioneOspite } from "./archivio";
import { PROTOCOLLO, type MessaggioGuest, type VistaPartita } from "./contratto";
import { BATTITO_MS, SALTO_MS, SILENZIO_MS, type Ascolto, type Telefono } from "./telefono";
import { ErroreRete, type GuastoRete, type Rete, type TrasportoOspite } from "./trasporto";
import { leggiMessaggioHost } from "./validazione";

const RIPROVA_MS = 2_500;

export interface DipendenzeOspite {
  rete: Rete;
  orologio: Orologio;
  archivio: ArchivioStanza;
}

/** Un telefono ospite: manda intenzioni, riceve la propria vista e si ricollega da solo con il token. */
export class Ospite implements Telefono {
  readonly #d: DipendenzeOspite;
  readonly #ascolto: Ascolto;
  #codice = "";
  #nome = "";
  #token: string | null = null;
  #trasporto: TrasportoOspite | null = null;
  /** Dopo il primo benvenuto (o con una sessione salvata) non ci si arrende piu': si riprova (CA-44). */
  #dentro = false;
  /** Cambia a ogni tentativo: gli eventi dei collegamenti vecchi si ignorano. */
  #tentativo = 0;
  #inCorso = false;
  #vivo = true;
  #riprova: ReturnType<typeof setTimeout> | null = null;
  #battito: ReturnType<typeof setInterval> | null = null;
  #sentito = 0;
  #ultimoBattito = 0;
  #partita: VistaPartita | null = null;

  constructor(d: DipendenzeOspite, ascolto: Ascolto) {
    this.#d = d;
    this.#ascolto = ascolto;
  }

  /** Ingresso dal modulo: se per questa stanza c'e' gia' un token, si riprende quel posto. */
  unisciti(codice: string, nome: string): Promise<void> {
    const salvata = this.#d.archivio.leggiOspite();
    this.#codice = codice;
    this.#nome = nome;
    this.#token = salvata?.codice === codice ? salvata.token : null;
    this.#ascolto.collegamento("connessione");
    return this.#collega();
  }

  /** Dopo un ricaricamento. */
  riprendi(sessione: SessioneOspite, nome: string): Promise<void> {
    this.#codice = sessione.codice;
    this.#token = sessione.token;
    this.#nome = nome;
    this.#dentro = true;
    this.#ascolto.collegamento("attesa-host");
    return this.#collega();
  }

  async #collega(): Promise<void> {
    if (!this.#vivo || this.#inCorso) return;
    this.#inCorso = true;
    this.#scarta();
    const n = ++this.#tentativo;
    try {
      const trasporto = await this.#d.rete.collega(this.#codice, {
        messaggio: (grezzo) => {
          if (n === this.#tentativo) this.#ricevi(grezzo);
        },
        caduta: () => {
          if (n === this.#tentativo) this.#perso("collegamento");
        },
      });
      if (!this.#vivo) return trasporto.chiudi();
      this.#trasporto = trasporto;
      this.#sentito = this.#ultimoBattito = this.#d.orologio();
      this.#battito = setInterval(() => this.#batti(), BATTITO_MS);
      this.#presentati();
    } catch (e) {
      this.#inCorso = false;
      if (this.#vivo) this.#perso(e instanceof ErroreRete ? e.guasto : "collegamento");
      return;
    }
    this.#inCorso = false;
  }

  #presentati(): void {
    // il nome conta solo al primo ingresso; al rientro basta che sia valido
    const base = { tipo: "unisciti", protocollo: PROTOCOLLO, nome: this.#nome || "?" } as const;
    this.#trasporto?.invia(this.#token === null ? base : { ...base, token: this.#token });
  }

  #perso(guasto: GuastoRete): void {
    this.#scarta();
    if (!this.#dentro) {
      this.#vivo = false;
      this.#ascolto.fallito(guasto);
      return;
    }
    this.#ascolto.collegamento("attesa-host");
    if (this.#riprova !== null) clearTimeout(this.#riprova);
    this.#riprova = setTimeout(() => void this.#collega(), RIPROVA_MS);
  }

  #scarta(): void {
    this.#tentativo++;
    if (this.#battito !== null) clearInterval(this.#battito);
    this.#battito = null;
    this.#trasporto?.chiudi();
    this.#trasporto = null;
  }

  #batti(): void {
    const ora = this.#d.orologio();
    if (ora - this.#ultimoBattito > SALTO_MS) this.#sentito = ora;
    this.#ultimoBattito = ora;
    if (ora - this.#sentito > SILENZIO_MS) return this.#perso("collegamento");
    this.#trasporto?.invia({ tipo: "battito" });
  }

  #ricevi(grezzo: unknown): void {
    const m = leggiMessaggioHost(grezzo);
    if (m === null) return;
    this.#sentito = this.#d.orologio();
    switch (m.tipo) {
      case "benvenuto":
        this.#dentro = true;
        this.#token = m.token;
        this.#d.archivio.salvaOspite({ codice: this.#codice, token: m.token });
        this.#ascolto.collegamento("attivo");
        break;
      case "stato":
        this.#partita = m.vista.partita;
        this.#ascolto.vista(m.vista);
        break;
      case "battito":
        this.#ascolto.tempo(m.turno, m.residuoMs);
        break;
      case "consegnaRifiutata":
        this.#ascolto.consegnaRifiutata(m.errori);
        break;
      case "errore":
        if (m.motivo === "non-in-stanza") {
          this.#d.archivio.cancellaOspite();
          this.#token = null;
          // dal modulo d'ingresso si entra come nuovi; al rientro il posto non c'e' piu'
          if (!this.#dentro) return this.#presentati();
          this.ferma();
          this.#ascolto.chiusa("non-in-stanza");
          return;
        }
        this.ferma();
        this.#ascolto.fallito(m.motivo);
        break;
      case "chiusa":
        // aperta in un'altra scheda: la sessione salvata serve a quella (D23)
        if (m.motivo !== "altrove") this.#d.archivio.cancellaOspite();
        this.ferma();
        this.#ascolto.chiusa(m.motivo);
        break;
    }
  }

  invia(m: MessaggioGuest): void {
    this.#trasporto?.invia(m);
  }

  risveglia(): void {
    if (!this.#vivo || this.#inCorso) return;
    const muto = this.#trasporto === null || this.#d.orologio() - this.#sentito > SALTO_MS;
    if (!this.#dentro || !muto) return;
    if (this.#riprova !== null) clearTimeout(this.#riprova);
    this.#ascolto.collegamento("attesa-host");
    void this.#collega();
  }

  sospendi(): void {
    // l'host accetta la pausa solo dal suggeritore: `mano` c'e' solo per lui
    if (this.#partita?.mano) this.invia({ tipo: "pausa", turno: this.#partita.turno });
  }

  esci(): void {
    this.invia({ tipo: "esci" });
    // in partita il posto resta: la sessione serve a rientrare (D19)
    if (this.#partita === null || this.#partita.fase === "fine") {
      this.#d.archivio.cancellaOspite();
    }
    this.ferma();
  }

  dimentica(): void {
    this.#d.archivio.cancellaOspite();
    this.ferma();
  }

  ferma(): void {
    this.#vivo = false;
    if (this.#riprova !== null) clearTimeout(this.#riprova);
    this.#scarta();
  }
}
