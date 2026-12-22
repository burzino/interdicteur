<script lang="ts">
  import Bollo from "./Bollo.svelte";

  interface Props {
    squadra: number;
    nome: string;
    valore: string;
    nota?: string;
    evidenza?: boolean;
    /** Posizione in classifica. */
    posizione?: number;
  }
  let { squadra, nome, valore, nota, evidenza = false, posizione }: Props = $props();
</script>

<li class={{ evidenza }} aria-current={evidenza ? "true" : undefined}>
  {#if posizione !== undefined}<span class="posizione">{posizione}º</span>{/if}
  <Bollo {squadra} />
  <span class="testi">
    <span class="nome">{nome}</span>
    {#if nota}<span class="nota">{nota}</span>{/if}
  </span>
  <span class="valore">{valore}</span>
</li>

<style>
  li {
    display: flex;
    align-items: center;
    gap: var(--spazio-3);
    min-height: 56px;
    padding: var(--spazio-2) var(--spazio-4) var(--spazio-2) var(--spazio-2);
    border: 2px solid transparent;
    border-radius: var(--raggio-xl);
    background: var(--colore-contenitore-superficie-basso);
    list-style: none;
  }
  .evidenza {
    border-color: var(--colore-primario);
  }
  .posizione {
    padding-left: var(--spazio-2);
    font: var(--testo-titolo);
    color: var(--colore-su-superficie-variante);
  }
  .testi {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .nome {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: var(--testo-titolo);
  }
  .nota {
    overflow-wrap: anywhere;
    font: var(--testo-corpo-piccolo);
    color: var(--colore-su-superficie-variante);
  }
  .valore {
    flex: none;
    font: var(--testo-titolo-sezione);
    font-variant-numeric: tabular-nums;
  }
</style>
