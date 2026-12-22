<script lang="ts">
  import type { Partita } from "../../gioco/modelli";
  import { squadraDiTurno } from "../../gioco/punteggi";
  import Bollo from "../componenti/Bollo.svelte";
  import Pagina from "../componenti/Pagina.svelte";
  import Pulsante from "../componenti/Pulsante.svelte";
  import RigaSquadra from "../componenti/RigaSquadra.svelte";
  import { stato } from "../contesto";
  import { conSegno, numero, t } from "../testi";

  let { partita }: { partita: Partita } = $props();

  const diTurno = $derived(squadraDiTurno(partita));
  const spareggio = $derived(partita.spareggi.at(-1));
  const inConto = $derived(partita.fase.tipo === "conto");
  const titolo = $derived(
    spareggio ? t.spareggio(partita.spareggi.length) : t.giro(partita.giro, partita.config.giri),
  );

  function notaSpareggio(i: number): string | undefined {
    const punti = spareggio?.[i];
    return punti === undefined || punti === null ? undefined : `${t.allaPari}: ${conSegno(punti)}`;
  }
</script>

<Pagina {titolo} onHome={() => stato.richiediUscita()} etichettaHome={t.esci}>
  <div class="corpo">
    <div class="squadra">
      <Bollo squadra={diTurno} grande />
      <p class="tocca">{t.tocca}</p>
      <h2>{partita.config.squadre[diTurno]}</h2>
    </div>
    {#if inConto}
      <div class="conto" role="status">
        <p class="preparati">{t.preparati}</p>
        {#key stato.secondiRimasti}<p class="numero">{Math.max(1, stato.secondiRimasti)}</p>{/key}
      </div>
    {:else}
      <p class="aiuto">{spareggio ? t.spareggioAiuto : t.prontiAiuto}</p>
      <ul aria-label={t.punteggi}>
        {#each partita.config.squadre as nome, i (i)}
          <RigaSquadra
            squadra={i}
            {nome}
            valore={numero(partita.punteggi[i])}
            nota={notaSpareggio(i)}
            evidenza={i === diTurno}
          />
        {/each}
      </ul>
    {/if}
  </div>

  {#snippet piede()}
    <Pulsante disabilitato={inConto} onClick={() => stato.inizia()}>{t.inizia}</Pulsante>
  {/snippet}
</Pagina>

<style>
  .corpo {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-4);
    text-align: center;
  }
  .squadra {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .tocca {
    margin-top: var(--spazio-3);
    color: var(--colore-su-superficie-variante);
  }
  h2 {
    max-width: 100%;
    font: var(--testo-nome-grande);
    overflow-wrap: anywhere;
  }
  .aiuto {
    font: var(--testo-corpo-piccolo);
    color: var(--colore-su-superficie-variante);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-2);
    margin: 0;
    padding: 0;
    text-align: left;
  }
  .preparati {
    font: var(--testo-titolo-sezione);
    color: var(--colore-su-superficie-variante);
  }
  .numero {
    font: var(--testo-display);
    font-size: 7.5rem;
    line-height: 1.2;
    color: var(--colore-primario);
    animation: entra var(--molla-spaziale) both;
  }
  @keyframes entra {
    from {
      transform: scale(1.3);
    }
  }
</style>
