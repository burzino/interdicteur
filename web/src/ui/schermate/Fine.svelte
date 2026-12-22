<script lang="ts">
  import type { Partita } from "../../gioco/modelli";
  import { classifica } from "../../gioco/punteggi";
  import Bollo from "../componenti/Bollo.svelte";
  import Pagina from "../componenti/Pagina.svelte";
  import Pulsante from "../componenti/Pulsante.svelte";
  import RigaSquadra from "../componenti/RigaSquadra.svelte";
  import { rotte, stato } from "../contesto";
  import { numero, t } from "../testi";

  let { partita }: { partita: Partita } = $props();

  const righe = $derived(classifica(partita));
</script>

<Pagina titolo={t.fine} onHome={() => rotte.vaiAllaHome()}>
  <div class="vincitore">
    <Bollo squadra={righe[0].squadra} grande />
    <p>{t.vince}</p>
    <h2>{partita.config.squadre[righe[0].squadra]}</h2>
  </div>
  <ol aria-label={t.classifica}>
    {#each righe as r (r.squadra)}
      <RigaSquadra
        squadra={r.squadra}
        nome={partita.config.squadre[r.squadra]}
        valore={numero(r.punti)}
        nota={r.spareggi.length > 0 ? t.alloSpareggio(r.spareggi) : undefined}
        evidenza={r.posizione === 1}
        posizione={r.posizione}
      />
    {/each}
  </ol>
  {#snippet piede()}
    <div class="azioni">
      <Pulsante onClick={() => stato.rivincita()}>{t.rivincita}</Pulsante>
      <Pulsante variante="tonale" onClick={() => rotte.vai("configurazione")}>{t.nuovaPartita}</Pulsante>
    </div>
  {/snippet}
</Pagina>

<style>
  .vincitore {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-bottom: var(--spazio-4);
    text-align: center;
  }
  .vincitore p {
    margin-top: var(--spazio-3);
    color: var(--colore-su-superficie-variante);
  }
  h2 {
    font: var(--testo-nome-grande);
    font-size: min(2.25rem, 11vw); /* "Squadra 1" intero anche con il testo molto ingrandito */
    color: var(--colore-primario);
    overflow-wrap: anywhere;
  }
  ol {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-2);
    margin: 0;
    padding: 0;
  }
  .azioni {
    display: flex;
    gap: var(--spazio-2);
  }
  .azioni :global(.pulsante) {
    padding-left: var(--spazio-2);
    padding-right: var(--spazio-2);
  }
</style>
