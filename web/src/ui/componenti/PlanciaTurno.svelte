<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Esito } from "../../gioco/modelli";
  import { SECONDI_AVVISO } from "../../gioco/partita";
  import { t } from "../testi";
  import IconaEsito from "./IconaEsito.svelte";

  /** Schermata del suggeritore, comune alle due modalita': tempo, carta e i tre esiti. */
  interface Props {
    titolo: string;
    secondi: number;
    /** Da 1 a 0. */
    frazione: number;
    /** Cambia a ogni carta: la nuova rientra con la sua animazione. */
    chiave: string;
    /** `Infinity` = illimitati. */
    passa: number;
    etichette: Record<Esito, string>;
    onPausa: () => void;
    onSegna: (e: Esito) => void;
    children: Snippet;
  }
  let { titolo, secondi, frazione, chiave, passa, etichette, onPausa, onSegna, children }: Props = $props();

  const agliSgoccioli = $derived(secondi <= SECONDI_AVVISO);
</script>

<main>
  <header>
    <button type="button" class="pausa" aria-label={t.pausa} onclick={() => onPausa()}>
      <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
        <path fill="currentColor" d="M6 19h4V5H6zm8-14v14h4V5z" />
      </svg>
    </button>
    <span class="nome">{titolo}</span>
    <span class={["tempo", { sgoccioli: agliSgoccioli }]} role="timer" aria-label={t.tempoRimasto}>
      {secondi}
    </span>
  </header>
  <div class="binario" aria-hidden="true">
    <div class={["barra", { sgoccioli: agliSgoccioli }]} style:transform="scaleX({frazione})"></div>
  </div>

  {#key chiave}
    <article class="carta">{@render children()}</article>
  {/key}

  <div class="azioni">
    <button type="button" class="vietata" onclick={() => onSegna("vietata")}>
      <IconaEsito esito="vietata" />{etichette.vietata}
    </button>
    <button type="button" class="passata" disabled={passa === 0} onclick={() => onSegna("passata")}>
      <IconaEsito esito="passata" />{t.passaRimasti(passa)}
    </button>
    <button type="button" class="indovinata" onclick={() => onSegna("indovinata")}>
      <IconaEsito esito="indovinata" />{etichette.indovinata}
    </button>
  </div>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-3);
    height: 100vh;
    height: 100dvh;
    max-width: var(--larghezza-max);
    margin: 0 auto;
    padding: calc(var(--spazio-2) + env(safe-area-inset-top)) calc(var(--margine-schermata) + env(safe-area-inset-right))
      calc(var(--spazio-4) + env(safe-area-inset-bottom)) calc(var(--margine-schermata) + env(safe-area-inset-left));
    user-select: none;
    -webkit-user-select: none;
  }
  header {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--spazio-2);
  }
  .pausa {
    flex: none;
    display: grid;
    place-items: center;
    width: var(--altezza-tocco);
    height: var(--altezza-tocco);
    margin-left: calc(-1 * var(--spazio-2));
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    cursor: pointer;
  }
  .pausa:active {
    background: color-mix(in srgb, currentColor 18%, transparent);
  }
  .nome {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: var(--testo-titolo);
  }
  .tempo {
    flex: none;
    font: var(--testo-display);
    font-variant-numeric: tabular-nums;
    color: var(--colore-primario);
  }
  .tempo.sgoccioli {
    color: var(--colore-errore);
  }
  .binario {
    flex: none;
    height: var(--passo-altezza);
    overflow: hidden;
    border-radius: var(--raggio-pieno);
    background: var(--colore-contenitore-superficie-massimo);
  }
  .barra {
    height: 100%;
    border-radius: var(--raggio-pieno);
    background: var(--colore-primario);
    transform-origin: left;
  }
  .barra.sgoccioli {
    background: var(--colore-errore);
  }
  .carta {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: safe center;
    overflow-y: auto;
    padding: var(--spazio-4);
    border: var(--spessore-contorno) solid var(--colore-bordo-livello);
    border-radius: var(--raggio-xxl);
    background: var(--colore-contenitore-superficie-alto);
    text-align: center;
    animation: entra var(--molla-effetti) both;
  }
  .azioni {
    flex: none;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--spazio-3);
  }
  .azioni button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--spazio-2);
    min-height: var(--altezza-pulsante-grande);
    padding: var(--spazio-2);
    border: var(--spessore-contorno) solid var(--colore-bordo-livello);
    border-radius: var(--raggio-pieno);
    font: var(--testo-titolo);
    cursor: pointer;
    transition:
      border-radius var(--durata-veloce) ease-out,
      transform var(--durata-veloce) ease-out;
  }
  .azioni button:not(:disabled):active {
    border-radius: var(--raggio-m);
    transform: scale(0.97);
  }
  .indovinata {
    grid-column: 1 / -1;
    background: var(--colore-primario);
    color: var(--colore-su-primario);
  }
  .vietata {
    background: var(--colore-contenitore-errore);
    color: var(--colore-su-contenitore-errore);
  }
  .passata {
    background: var(--colore-contenitore-secondario);
    color: var(--colore-su-contenitore-secondario);
  }
  .azioni button:disabled {
    cursor: not-allowed;
    background: color-mix(in srgb, var(--colore-su-superficie) 12%, transparent);
    color: color-mix(in srgb, var(--colore-su-superficie) 38%, transparent);
  }
  @keyframes entra {
    from {
      opacity: 0;
    }
  }
  /* telefoni bassi: la carta resta intera, senza scorrere */
  @media (max-height: 600px) {
    main {
      gap: var(--spazio-2);
      padding-bottom: calc(var(--spazio-2) + env(safe-area-inset-bottom));
    }
    .azioni {
      gap: var(--spazio-2);
    }
    .azioni button {
      min-height: var(--altezza-pulsante);
    }
  }
</style>
