<script lang="ts">
  import { carta } from "../../data/carte";
  import type { Fase, Partita } from "../../gioco/modelli";
  import { puntiEsito, puntiTurno, squadraDiTurno } from "../../gioco/punteggi";
  import PaginaRiepilogo from "../componenti/PaginaRiepilogo.svelte";
  import { stato } from "../contesto";
  import { ESITO, t } from "../testi";

  interface Props {
    partita: Partita;
    fase: Extract<Fase, { tipo: "riepilogo" }>;
  }
  let { partita, fase }: Props = $props();

  const penalita = $derived(partita.config.penalita);
</script>

<PaginaRiepilogo
  squadra={partita.config.squadre[squadraDiTurno(partita)]}
  righe={fase.giocate.map((g) => ({
    testo: carta(g.id).parola,
    esito: g.esito,
    punti: puntiEsito(g.esito, penalita),
  }))}
  scaduto={carta(fase.scaduta).parola}
  punti={puntiTurno(fase.giocate, penalita)}
  vuoto={t.nessunaCarta}
  etichette={ESITO}
  onEsci={() => stato.richiediUscita()}
  onCorreggi={(i, e) => stato.correggi(i, e)}
  onConferma={() => stato.conferma()}
/>
