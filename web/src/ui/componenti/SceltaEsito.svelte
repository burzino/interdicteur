<script lang="ts">
  import { ESITI, type Esito } from "../../gioco/modelli";
  import IconaEsito from "./IconaEsito.svelte";

  interface Props {
    valore: Esito;
    etichetta: string;
    etichette: Record<Esito, string>;
    onCambia: (e: Esito) => void;
  }
  let { valore, etichetta, etichette, onCambia }: Props = $props();
  const id = $props.id();
</script>

<div class="scelta" role="radiogroup" aria-label={etichetta}>
  {#each ESITI as e (e)}
    <label class={["voce", e, { "scelta-ora": e === valore }]}>
      <input
        class="solo-lettori"
        type="radio"
        name={id}
        checked={e === valore}
        aria-label={etichette[e]}
        onchange={() => onCambia(e)}
      />
      <IconaEsito esito={e} />
    </label>
  {/each}
</div>

<style>
  .scelta {
    flex: none;
    display: flex;
    gap: 2px;
  }
  .voce {
    position: relative;
    display: grid;
    place-items: center;
    width: var(--altezza-tocco);
    height: var(--altezza-tocco);
    border: 1px solid var(--colore-contorno);
    border-radius: var(--raggio-xs);
    color: var(--colore-su-superficie-variante);
    cursor: pointer;
  }
  .voce:first-child {
    border-radius: var(--raggio-pieno) var(--raggio-xs) var(--raggio-xs) var(--raggio-pieno);
  }
  .voce:last-child {
    border-radius: var(--raggio-xs) var(--raggio-pieno) var(--raggio-pieno) var(--raggio-xs);
  }
  .indovinata.scelta-ora {
    background: var(--colore-primario);
    color: var(--colore-su-primario);
    border-color: var(--colore-primario);
  }
  .vietata.scelta-ora {
    background: var(--colore-errore);
    color: var(--colore-su-errore);
    border-color: var(--colore-errore);
  }
  .passata.scelta-ora {
    background: var(--colore-secondario);
    color: var(--colore-su-secondario);
    border-color: var(--colore-secondario);
  }
  .voce:has(input:focus-visible) {
    outline: 3px solid var(--colore-primario);
    outline-offset: 2px;
  }
</style>
