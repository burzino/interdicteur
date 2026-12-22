<script lang="ts">
  import { puntiDi } from "../../../bigliettini/partita";
  import { nomePredefinito } from "../../../gioco/configurazione";
  import type { Vista, VistaPartita } from "../../../rete/contratto";
  import PaginaRiepilogo from "../../componenti/PaginaRiepilogo.svelte";
  import { COME_CLASSICA, DA_CLASSICA, ESITO_BIGLIETTINO, tb } from "../../testiBigliettini";
  import { stanza } from "./contesto";

  interface Props {
    vista: Vista;
    partita: VistaPartita;
    riepilogo: NonNullable<VistaPartita["riepilogo"]>;
  }
  let { vista, partita, riepilogo }: Props = $props();

  const penalita = $derived(vista.opzioni.penalita);
  // I testi nella stanza sono unici: valgono come identificativo
  const giocate = $derived(riepilogo.righe.map((r) => ({ id: r.testo, esito: r.esito })));
</script>

<PaginaRiepilogo
  squadra={nomePredefinito(partita.squadraDiTurno)}
  righe={riepilogo.righe.map((r) => ({
    testo: r.testo,
    esito: COME_CLASSICA[r.esito],
    punti: puntiDi([{ id: r.testo, esito: r.esito }], penalita),
  }))}
  scaduto={riepilogo.scaduto}
  punti={puntiDi(giocate, penalita)}
  vuoto={tb.nessuno}
  etichette={ESITO_BIGLIETTINO}
  onEsci={() => (stanza.chiediUscita = true)}
  onCorreggi={(indice, e) =>
    stanza.invia({ tipo: "correggi", turno: partita.turno, indice, esito: DA_CLASSICA[e] })}
  onConferma={() => stanza.invia({ tipo: "conferma", turno: partita.turno })}
/>
