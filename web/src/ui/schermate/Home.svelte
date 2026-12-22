<script lang="ts">
  import DialogoConferma from "../componenti/DialogoConferma.svelte";
  import Pulsante from "../componenti/Pulsante.svelte";
  import { storageDelBrowser } from "../../data/archivio";
  import { creaArchivioStanza } from "../../rete/archivio";
  import { rotte, stato } from "../contesto";
  import { t } from "../testi";

  const archivioStanza = creaArchivioStanza(storageDelBrowser());
  /** Stanza in cui si puo' rientrare: la propria, o quella di cui si ha il token. */
  const stanza = archivioStanza.leggiStanza()?.codice ?? archivioStanza.leggiOspite()?.codice;

  let chiediNuova = $state(false);

  function toccaNuova(): void {
    if (stato.inCorso) chiediNuova = true;
    else rotte.vai("configurazione");
  }
</script>

<main class="home">
  <div class="contenuto">
    <div class="hero">
      <img class="medaglione" src="{import.meta.env.BASE_URL}icona.svg" alt="" width="120" height="120" />
      <h1>{t.titolo}</h1>
      <p>{t.homeSottotitolo}</p>
    </div>
    <div class="azioni">
      {#if stato.inCorso}
        <Pulsante variante="pieno" onClick={() => rotte.vai("partita")}>{t.riprendiPartita}</Pulsante>
      {/if}
      {#if stanza !== undefined}
        <Pulsante onClick={() => rotte.vai("bigliettini", stanza)}>{t.rientra(stanza)}</Pulsante>
      {/if}
      <Pulsante variante="tonale" onClick={toccaNuova}>
        <span class="modalita"><span>{t.classica}</span><small>{t.classicaDescrizione}</small></span>
      </Pulsante>
      <Pulsante variante="tonale" onClick={() => rotte.vai("bigliettini")}>
        <span class="modalita"><span>{t.bigliettini}</span><small>{t.bigliettiniDescrizione}</small></span>
      </Pulsante>
      <Pulsante variante="contorno" onClick={() => rotte.vai("come-si-gioca")}>{t.comeSiGioca}</Pulsante>
    </div>
  </div>
  <!-- Dopo il contenuto, così sta sopra e riceve i tocchi -->
  <button class="impostazioni" type="button" aria-label={t.impostazioni} onclick={() => rotte.vai("impostazioni")}>
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor">
      <path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58ZM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2Z" />
    </svg>
  </button>
</main>

<DialogoConferma
  aperto={chiediNuova}
  titolo={t.nuovaTitolo}
  messaggio={t.nuovaMessaggio}
  etichettaSi={t.nuovaPartita}
  etichettaNo={t.annulla}
  onSi={() => {
    chiediNuova = false;
    rotte.vai("configurazione");
  }}
  onNo={() => (chiediNuova = false)}
/>

<style>
  .home {
    position: relative;
    min-height: 100dvh;
    display: flex;
    justify-content: center;
    padding: env(safe-area-inset-top) var(--margine-schermata) 0;
    background: var(--colore-sfondo);
    color: var(--colore-su-sfondo);
  }
  .contenuto {
    width: 100%;
    max-width: var(--larghezza-max);
    display: flex;
    flex-direction: column;
    text-align: center;
  }
  /* medaglione e titolo centrati nello spazio sopra i pulsanti */
  .hero {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--spazio-5);
    padding: var(--spazio-7) 0 var(--spazio-5);
  }
  .medaglione {
    width: 120px;
    height: 120px;
    border-radius: var(--raggio-xxl);
    border: var(--spessore-contorno) solid var(--colore-bordo-livello);
  }
  h1 {
    font: var(--testo-display);
    font-size: min(2.75rem, 14vw); /* con il testo molto ingrandito resta nello schermo */
    color: var(--colore-primario);
  }
  .hero p {
    max-width: 18rem;
    color: var(--colore-su-superficie-variante);
  }
  .azioni {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-3);
    padding-bottom: calc(var(--spazio-6) + env(safe-area-inset-bottom));
  }
  .modalita {
    display: flex;
    flex-direction: column;
  }
  small {
    font: var(--testo-corpo-piccolo);
  }
  .impostazioni {
    position: absolute;
    top: calc(var(--spazio-2) + env(safe-area-inset-top));
    right: var(--spazio-2);
    width: var(--altezza-tocco);
    height: var(--altezza-tocco);
    display: grid;
    place-items: center;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--colore-su-sfondo);
    cursor: pointer;
  }
  .impostazioni:hover {
    background: color-mix(in srgb, currentColor 10%, transparent);
  }
</style>
