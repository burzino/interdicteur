import { storageDelBrowser } from "../../../data/archivio";
import { creaArchivioStanza } from "../../../rete/archivio";
import { casualeSicuro } from "../../../rete/codice";
import { retePeer } from "../../../rete/retePeer";
import { rotte, stato } from "../../contesto";
import { effettiDelBrowser } from "../../effetti";
import { StatoStanza } from "../../stanza.svelte";

/** Istanza unica, creata al primo ingresso in Bigliettini. */
export const stanza = new StatoStanza({
  rete: retePeer,
  archivio: creaArchivioStanza(storageDelBrowser()),
  orologio: () => Date.now(),
  cronometro: () => performance.now(),
  casuale: casualeSicuro,
  effetti: effettiDelBrowser,
  avvisi: () => stato.aspetto,
  onCodice: (codice) => rotte.impostaCodice(codice),
});

export function allaHome(): void {
  rotte.vaiAllaHome();
}
