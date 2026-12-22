<script lang="ts">
  import type { VistaPartita } from "../../../rete/contratto";
  import PlanciaTurno from "../../componenti/PlanciaTurno.svelte";
  import TestoAdattivo from "../../componenti/TestoAdattivo.svelte";
  import { DA_CLASSICA, ESITO_BIGLIETTINO, MANCHE_TESTI, tb } from "../../testiBigliettini";
  import { stanza } from "./contesto";

  let { partita, mano }: { partita: VistaPartita; mano: NonNullable<VistaPartita["mano"]> } = $props();

  const manche = $derived(stanza.vista && MANCHE_TESTI[stanza.vista.opzioni.manche[partita.manche]]);
</script>

<PlanciaTurno
  titolo={manche?.nome ?? ""}
  secondi={stanza.secondi}
  frazione={stanza.frazione}
  chiave="{mano.id}-{mano.mossa}"
  passa={partita.passaRimasti ?? Infinity}
  etichette={ESITO_BIGLIETTINO}
  onPausa={() => stanza.invia({ tipo: "pausa", turno: partita.turno })}
  onSegna={(e) =>
    stanza.invia({
      tipo: "segna",
      turno: partita.turno,
      bigliettino: mano.id,
      mossa: mano.mossa,
      esito: DA_CLASSICA[e],
    })}
>
  <h1><TestoAdattivo testo={mano.testo} maxRighe={4} /></h1>
  <p>{manche?.regola}</p>
  <p>{tb.rimasti(partita.rimasti)}</p>
</PlanciaTurno>

<style>
  h1 {
    margin-bottom: var(--spazio-4);
    font: var(--testo-nome-grande);
  }
  p {
    font: var(--testo-corpo-piccolo);
    color: var(--colore-su-superficie-variante);
  }
  p + p {
    margin-top: var(--spazio-2);
  }
</style>
