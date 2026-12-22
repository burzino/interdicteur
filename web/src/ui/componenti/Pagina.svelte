<script lang="ts">
  import type { Snippet } from "svelte";
  import BarraApp from "./BarraApp.svelte";

  interface Props {
    titolo: string;
    onHome?: () => void;
    etichettaHome?: string;
    onIndietro?: () => void;
    children: Snippet;
    piede?: Snippet;
    azione?: Snippet;
  }
  let { titolo, onHome, etichettaHome, onIndietro, children, piede, azione }: Props = $props();

  let scorso = $state(false);
</script>

<div class="pagina">
  <BarraApp {titolo} {onHome} {etichettaHome} {onIndietro} sollevata={scorso} {azione} />
  <!-- svelte-ignore a11y_no_noninteractive_tabindex: serve a scorrere il testo da tastiera -->
  <main class="scorrevole" tabindex="0" onscroll={(e) => (scorso = e.currentTarget.scrollTop > 0)}>
    <div class="colonna">
      {@render children()}
    </div>
  </main>
  {#if piede}
    <footer class="piede">
      <div class="colonna">
        {@render piede()}
      </div>
    </footer>
  {/if}
</div>

<style>
  .pagina {
    display: flex;
    flex-direction: column;
    height: 100vh;
    height: 100dvh;
    background: var(--colore-sfondo);
    color: var(--colore-su-sfondo);
  }
  .scorrevole {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding-left: env(safe-area-inset-left);
    padding-right: env(safe-area-inset-right);
  }
  .scorrevole:focus-visible {
    outline-offset: -3px;
  }
  .colonna {
    width: 100%;
    max-width: var(--larghezza-max);
    margin: 0 auto;
    padding: var(--spazio-2) var(--margine-schermata) var(--spazio-4);
  }
  /* Barra azioni: livello 2, raggio superiore 28, sopra gli inset di sistema */
  .piede {
    flex: none;
    background: var(--colore-contenitore-superficie);
    border: var(--spessore-contorno) solid var(--colore-bordo-livello);
    border-bottom: 0;
    border-radius: var(--raggio-xl) var(--raggio-xl) 0 0;
    padding-left: env(safe-area-inset-left);
    padding-right: env(safe-area-inset-right);
    padding-bottom: env(safe-area-inset-bottom);
  }
  .piede .colonna {
    padding-top: var(--spazio-4);
    padding-bottom: var(--spazio-4);
  }
  /* senza piede, il contenuto scorrevole rispetta l'area sicura in basso */
  .scorrevole:last-child {
    padding-bottom: env(safe-area-inset-bottom);
  }
</style>
