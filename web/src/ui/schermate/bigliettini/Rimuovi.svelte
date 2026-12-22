<script lang="ts">
  import type { GiocatoreVista } from "../../../rete/contratto";
  import DialogoConferma from "../../componenti/DialogoConferma.svelte";
  import { t } from "../../testi";
  import { tb } from "../../testiBigliettini";
  import { stanza } from "./contesto";

  let { giocatore }: { giocatore: GiocatoreVista } = $props();
  let aperto = $state(false);
</script>

<button type="button" aria-label={tb.rimuovi(giocatore.nome)} onclick={() => (aperto = true)}>
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
    />
  </svg>
</button>
<DialogoConferma
  {aperto}
  titolo={tb.rimuoviTitolo(giocatore.nome)}
  messaggio={tb.rimuoviMessaggio}
  etichettaSi={tb.rimuoviSi}
  etichettaNo={t.annulla}
  onSi={() => {
    aperto = false;
    stanza.comanda({ tipo: "rimuovi", giocatore: giocatore.id });
  }}
  onNo={() => (aperto = false)}
/>

<style>
  button {
    flex: none;
    display: grid;
    place-items: center;
    width: var(--altezza-tocco);
    height: var(--altezza-tocco);
    margin-right: calc(-1 * var(--spazio-3));
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--colore-su-superficie-variante);
    cursor: pointer;
  }
  button:active {
    background: color-mix(in srgb, currentColor 18%, transparent);
  }
</style>
