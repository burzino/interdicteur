<script lang="ts">
  import type { Partita } from "../../gioco/modelli";
  import { squadraDiTurno } from "../../gioco/punteggi";
  import Pagina from "../componenti/Pagina.svelte";
  import Pulsante from "../componenti/Pulsante.svelte";
  import { stato } from "../contesto";
  import { t } from "../testi";

  let { partita }: { partita: Partita } = $props();
</script>

<Pagina titolo={t.inPausa} onHome={() => stato.richiediUscita()} etichettaHome={t.esci}>
  <div class="corpo">
    <p class="nome">{partita.config.squadre[squadraDiTurno(partita)]}</p>
    <p class="etichetta">{t.tempoRimasto}</p>
    <p class="tempo">{t.secondi(stato.secondiRimasti)}</p>
    <p class="etichetta">{t.inPausaAiuto}</p>
  </div>
  {#snippet piede()}
    <Pulsante onClick={() => stato.riprendi()}>{t.riprendi}</Pulsante>
  {/snippet}
</Pagina>

<style>
  .corpo {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-2);
    padding-top: var(--spazio-7);
    text-align: center;
  }
  .nome {
    margin-bottom: var(--spazio-5);
    font: var(--testo-titolo-sezione);
    overflow-wrap: anywhere;
  }
  .etichetta {
    color: var(--colore-su-superficie-variante);
  }
  .tempo {
    margin-bottom: var(--spazio-5);
    font: var(--testo-display);
    color: var(--colore-primario);
  }
</style>
