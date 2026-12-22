<script lang="ts">
  import { untrack } from "svelte";
  import {
    DURATE_TURNO,
    MANCHE,
    MAX_A_TESTA,
    MAX_TEMA,
    MIN_A_TESTA,
    NUMERI_SQUADRE,
    PASSA_TURNO,
    type Opzioni,
  } from "../../../bigliettini/modelli";
  import CampoTesto from "../../componenti/CampoTesto.svelte";
  import Contatore from "../../componenti/Contatore.svelte";
  import Interruttore from "../../componenti/Interruttore.svelte";
  import Scheda from "../../componenti/Scheda.svelte";
  import Selettore from "../../componenti/Selettore.svelte";
  import { t } from "../../testi";
  import { MANCHE_TESTI, tb } from "../../testiBigliettini";

  let { opzioni, onCambia }: { opzioni: Opzioni; onCambia: (o: Opzioni) => void } = $props();
  const cambia = (m: Partial<Opzioni>) => onCambia({ ...opzioni, ...m });

  // Locale: l'host ripulisce gli spazi finali, e scrivendo sparirebbero sotto le dita
  let tema = $state(untrack(() => opzioni.tema));
</script>

<div class="opzioni">
  <Contatore
    etichetta={tb.aTesta}
    valore={opzioni.aTesta}
    min={MIN_A_TESTA}
    max={MAX_A_TESTA}
    onCambia={(aTesta) => cambia({ aTesta })}
  />
  <Scheda titolo={tb.numeroSquadre}>
    <Selettore
      etichetta={tb.numeroSquadre}
      opzioni={NUMERI_SQUADRE.map((n) => ({ valore: `${n}`, etichetta: `${n}` }))}
      valore={`${opzioni.squadre}`}
      onCambia={(v) => cambia({ squadre: NUMERI_SQUADRE.find((n) => `${n}` === v) })}
    />
  </Scheda>
  <Scheda titolo={t.durata}>
    <Selettore
      etichetta={t.durata}
      opzioni={DURATE_TURNO.map((d) => ({ valore: `${d}`, etichetta: t.secondi(d) }))}
      valore={`${opzioni.durata}`}
      onCambia={(v) => cambia({ durata: DURATE_TURNO.find((d) => `${d}` === v) })}
    />
  </Scheda>
  <Scheda titolo={tb.manche}>
    {#each MANCHE as m (m)}
      {@render casella(m)}
    {/each}
  </Scheda>
  <Scheda titolo={t.passaPerTurno}>
    <Selettore
      etichetta={t.passaPerTurno}
      opzioni={PASSA_TURNO.map((p) =>
        p === null ? { valore: "null", etichetta: "∞", lettura: t.illimitati } : { valore: `${p}`, etichetta: `${p}` },
      )}
      valore={`${opzioni.passa}`}
      onCambia={(v) => cambia({ passa: PASSA_TURNO.find((p) => `${p}` === v) })}
    />
  </Scheda>
  <Scheda titolo={t.penalita}>
    <Interruttore
      etichetta={tb.penalitaDescrizione}
      valore={opzioni.penalita}
      onCambia={(penalita) => cambia({ penalita })}
    />
  </Scheda>
  <CampoTesto
    etichetta={tb.tema}
    segnaposto={tb.temaEsempio}
    maxLunghezza={MAX_TEMA}
    valore={tema}
    onCambia={(v) => {
      tema = v;
      cambia({ tema: v });
    }}
  />
</div>

{#snippet casella(m: (typeof MANCHE)[number])}
  <label>
    <input
      type="checkbox"
      checked={opzioni.manche.includes(m)}
      disabled={opzioni.manche.length === 1 && opzioni.manche[0] === m}
      onchange={(e) => {
        const scelta = e.currentTarget.checked;
        cambia({ manche: MANCHE.filter((x) => (x === m ? scelta : opzioni.manche.includes(x))) });
      }}
    />
    <span>{MANCHE_TESTI[m].nome}</span>
  </label>
{/snippet}

<style>
  .opzioni {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-3);
  }
  label {
    display: flex;
    align-items: center;
    gap: var(--spazio-3);
    min-height: var(--altezza-tocco);
    cursor: pointer;
  }
</style>
