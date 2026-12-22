<script lang="ts">
  import type { Esito } from "../../gioco/modelli";

  /** Icona dell'esito: spunta, croce, freccia. L'esito non si riconosce solo dal colore (CA-26). */
  let { esito, misura = 24 }: { esito: Esito; misura?: number } = $props();

  const TRACCIATI: Record<Esito, string> = {
    indovinata: "m9.55 17.65-4.4-4.4 1.4-1.4 3 3 7.9-7.9 1.4 1.4z",
    vietata: "M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
    passata: "M6 18l8.5-6L6 6zm10-12v12h2V6z",
  };
</script>

<svg viewBox="0 0 24 24" width={misura} height={misura} aria-hidden="true" focusable="false">
  <path fill="currentColor" d={TRACCIATI[esito]} />
</svg>

<style>
  svg {
    flex: none;
  }
</style>
