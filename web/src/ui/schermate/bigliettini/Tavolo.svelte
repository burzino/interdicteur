<script lang="ts">
  import { totali } from "../../../bigliettini/partita";
  import { nomePredefinito } from "../../../gioco/configurazione";
  import type { Vista, VistaPartita } from "../../../rete/contratto";
  import Bollo from "../../componenti/Bollo.svelte";
  import DialogoConferma from "../../componenti/DialogoConferma.svelte";
  import Pagina from "../../componenti/Pagina.svelte";
  import Pulsante from "../../componenti/Pulsante.svelte";
  import RigaSquadra from "../../componenti/RigaSquadra.svelte";
  import { numero, t } from "../../testi";
  import { MANCHE_TESTI, tb } from "../../testiBigliettini";
  import { stanza } from "./contesto";

  /** Cio' che vede chi non ha un bigliettino in mano, compreso il suggeritore prima del turno e in pausa. */
  let { vista, partita }: { vista: Vista; partita: VistaPartita } = $props();

  const fase = $derived(partita.fase);
  const mio = $derived(stanza.suggerisco);
  const nome = $derived(stanza.nomeDi(partita.suggeritore));
  const manche = $derived(MANCHE_TESTI[vista.opzioni.manche[partita.manche]]);
  const punti = $derived(totali(partita.punti));
  const assenti = $derived(vista.giocatori.filter((g) => !g.connesso).map((g) => g.nome));

  const annuncio = $derived(
    fase === "pronti"
      ? mio ? tb.toccaATe : tb.toccaA(nome)
      : fase === "turno" ? tb.suggerisce(nome) : fase === "pausa" ? t.inPausa : tb.controlla(nome),
  );
  const aiuto = $derived(
    fase === "pronti"
      ? mio ? tb.iniziaAiuto : tb.attesaInizio
      : fase === "pausa" ? (mio ? tb.inPausaMio : tb.inPausaAltri) : "",
  );

  // L'host sblocca un turno fermo di qualcun altro (D15)
  const intervento = $derived(
    !stanza.sonoHost || mio || fase === "turno" ? null : fase === "pronti" ? ("salta" as const) : ("termina" as const),
  );
  /** Turno per cui si e' chiesta conferma: se intanto cambia, la domanda decade. */
  let chiesto = $state<number | null>(null);
</script>

<Pagina
  titolo={tb.mancheDi(partita.manche + 1, vista.opzioni.manche.length)}
  onHome={() => (stanza.chiediUscita = true)}
  etichettaHome={tb.esci}
  piede={intervento || (mio && fase !== "turno") ? azione : undefined}
>
  <div class="corpo">
    <div class="manche">
      <h2>{manche.nome}</h2>
      <p>{manche.regola}</p>
    </div>
    <div class="turno">
      <Bollo squadra={partita.squadraDiTurno} grande />
      <p class="nota">{nomePredefinito(partita.squadraDiTurno)}</p>
      <p class="annuncio" role="status">{annuncio}</p>
      {#if fase === "turno" || fase === "pausa"}
        <p class={["tempo", { fermo: fase === "pausa" }]} role="timer" aria-label={t.tempoRimasto}>
          {t.secondi(stanza.secondi)}
        </p>
      {/if}
      {#if aiuto}<p class="nota">{aiuto}</p>{/if}
    </div>
    <p class="rimasti">{tb.rimasti(partita.rimasti)}</p>
    <ul aria-label={t.punteggi}>
      {#each punti as p, i (i)}
        <RigaSquadra squadra={i} nome={nomePredefinito(i)} valore={numero(p)} evidenza={i === partita.squadraDiTurno} />
      {/each}
    </ul>
    {#if assenti.length > 0}<p class="nota" role="status">{tb.assenti(assenti.join(", "))}</p>{/if}
    {#if stanza.sonoHost}<p class="nota">{tb.tieniAperto}</p>{/if}
  </div>
</Pagina>

{#snippet azione()}
  {#if mio && fase === "pronti"}
    <Pulsante onClick={() => stanza.invia({ tipo: "inizia", turno: partita.turno })}>{t.inizia}</Pulsante>
  {:else if mio && fase === "pausa"}
    <Pulsante onClick={() => stanza.invia({ tipo: "riprendi", turno: partita.turno })}>{t.riprendi}</Pulsante>
  {:else if intervento}
    <Pulsante variante="contorno" onClick={() => (chiesto = partita.turno)}>
      {intervento === "salta" ? tb.salta(nome) : tb.termina}
    </Pulsante>
  {/if}
{/snippet}

<DialogoConferma
  aperto={intervento !== null && chiesto === partita.turno}
  titolo={intervento === "salta" ? tb.saltaTitolo(nome) : tb.terminaTitolo}
  messaggio={intervento === "salta" ? tb.saltaMessaggio : tb.terminaMessaggio}
  etichettaSi={intervento === "salta" ? tb.saltaSi : tb.terminaSi}
  etichettaNo={t.annulla}
  onSi={() => {
    chiesto = null;
    if (intervento) stanza.comanda({ tipo: intervento, turno: partita.turno });
  }}
  onNo={() => (chiesto = null)}
/>

<style>
  .corpo {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-4);
    text-align: center;
  }
  .manche {
    padding: var(--spazio-3) var(--spazio-4);
    border: var(--spessore-contorno) solid var(--colore-bordo-livello);
    border-radius: var(--raggio-xl);
    background: var(--colore-contenitore-primario);
    color: var(--colore-su-contenitore-primario);
  }
  h2 {
    font: var(--testo-titolo-sezione);
  }
  .manche p {
    font: var(--testo-corpo-piccolo);
  }
  .turno {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--spazio-1);
  }
  .annuncio {
    max-width: 100%;
    font: var(--testo-titolo-schermata);
    overflow-wrap: anywhere;
  }
  .tempo {
    font: var(--testo-display);
    font-variant-numeric: tabular-nums;
    color: var(--colore-primario);
  }
  .tempo.fermo {
    color: var(--colore-su-superficie-variante);
  }
  .rimasti {
    font: var(--testo-titolo);
  }
  .nota {
    text-align: center;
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
</style>
