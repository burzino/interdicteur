<script lang="ts">
  import { carta } from "../../data/carte";
  import type { Fase, Partita } from "../../gioco/modelli";
  import { passaRimasti } from "../../gioco/partita";
  import { squadraDiTurno } from "../../gioco/punteggi";
  import PlanciaTurno from "../componenti/PlanciaTurno.svelte";
  import TestoAdattivo from "../componenti/TestoAdattivo.svelte";
  import { stato } from "../contesto";
  import { ESITO, t } from "../testi";

  interface Props {
    partita: Partita;
    fase: Extract<Fase, { tipo: "turno" }>;
  }
  let { partita, fase }: Props = $props();

  const c = $derived(carta(fase.carta));
</script>

<PlanciaTurno
  titolo={partita.config.squadre[squadraDiTurno(partita)]}
  secondi={stato.secondiRimasti}
  frazione={stato.frazioneRimasta}
  chiave={fase.carta}
  passa={passaRimasti(partita.config.passa, fase.giocate)}
  etichette={ESITO}
  onPausa={() => stato.pausa()}
  onSegna={(e) => stato.segna(e)}
>
  <h1><TestoAdattivo testo={c.parola} /></h1>
  <h2>{t.nonDire}</h2>
  <ul>
    {#each c.vietate as v (v)}<li>{v}</li>{/each}
  </ul>
</PlanciaTurno>

<style>
  h1 {
    flex: none;
    font: var(--testo-nome-grande);
  }
  h2 {
    flex: none;
    margin-top: var(--spazio-3);
    padding-top: var(--spazio-3);
    border-top: 2px solid var(--colore-errore);
    font: var(--testo-etichetta);
    color: var(--colore-errore);
  }
  ul {
    flex: none;
    margin: var(--spazio-1) 0 0;
    padding: 0;
    list-style: none;
  }
  li {
    padding: 2px 0;
    font: var(--testo-titolo-sezione);
  }
</style>
