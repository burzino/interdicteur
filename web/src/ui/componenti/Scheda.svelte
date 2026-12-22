<script lang="ts">
  import type { Snippet } from "svelte";

  /** Scheda di gruppo (design 3): superficie bassa, raggio xl, titolo in etichetta. */
  let { titolo, children }: { titolo: string; children: Snippet } = $props();
  const id = $props.id();
</script>

<section aria-labelledby={id}>
  <h2 {id}>{titolo}</h2>
  {@render children()}
</section>

<style>
  section {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-2);
    padding: var(--spazio-3) var(--spazio-4) var(--spazio-4);
    border: var(--spessore-contorno) solid var(--colore-bordo-livello);
    border-radius: var(--raggio-xl);
    background: var(--colore-contenitore-superficie-basso);
  }
  h2 {
    font: var(--testo-etichetta);
    color: var(--colore-primario);
  }
</style>
