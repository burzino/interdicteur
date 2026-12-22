import { creaArchivio, storageDelBrowser } from "../data/archivio";
import { casualeDefault } from "../gioco/casuale";
import { effettiDelBrowser } from "./effetti";
import { Rotte } from "./rotte.svelte";
import { StatoApp } from "./stato.svelte";

/** Istanze uniche dell'app in produzione. I test costruiscono le proprie. */
export const stato = new StatoApp({
  archivio: creaArchivio(storageDelBrowser()),
  orologio: () => Date.now(),
  casuale: casualeDefault,
  effetti: effettiDelBrowser,
});
export const rotte = new Rotte(stato);
