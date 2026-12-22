<script lang="ts">
  import DialogoConferma from "../../componenti/DialogoConferma.svelte";
  import Pagina from "../../componenti/Pagina.svelte";
  import Pulsante from "../../componenti/Pulsante.svelte";
  import { t } from "../../testi";
  import { tb } from "../../testiBigliettini";
  import { allaHome, stanza } from "./contesto";

  const TESTI = {
    connessione: [tb.collegamento, tb.collegamentoInCorso],
    attivo: [tb.collegamento, tb.collegamentoInCorso],
    "attesa-host": [tb.attesaHost, tb.attesaHostAiuto],
    riapertura: [tb.riapertura, tb.riaperturaAiuto],
  } as const;
  const stato = $derived(stanza.collegamento ?? "connessione");
  const [titolo, aiuto] = $derived(TESTI[stato]);
  const haPosto = $derived(stato === "attesa-host" || stato === "riapertura");

  let chiediRinuncia = $state(false);

  function lascia(): void {
    stanza.lascia();
    allaHome();
  }
</script>

<Pagina {titolo}>
  <div class="corpo" role="status">
    <span class="giro" aria-hidden="true"></span>
    <p>{aiuto}</p>
  </div>
  {#snippet piede()}
    {#if haPosto}
      <div class="azioni">
        <Pulsante variante="tonale" onClick={lascia}>{tb.tornaDopo}</Pulsante>
        <Pulsante variante="contorno" onClick={() => (chiediRinuncia = true)}>
          {stanza.sonoHost ? tb.chiudiStanza : tb.abbandona}
        </Pulsante>
      </div>
    {:else}
      <!-- resta sul modulo, con il codice gia' scritto -->
      <Pulsante variante="tonale" onClick={() => stanza.lascia()}>{t.annulla}</Pulsante>
    {/if}
  {/snippet}
</Pagina>

<DialogoConferma
  aperto={chiediRinuncia}
  titolo={stanza.sonoHost ? tb.esciHostTitolo : tb.esciTitolo}
  messaggio={stanza.sonoHost ? tb.esciHostMessaggio : tb.abbandonaMessaggio}
  etichettaSi={stanza.sonoHost ? tb.chiudiStanza : tb.abbandona}
  etichettaNo={t.annulla}
  onSi={() => {
    stanza.dimentica();
    allaHome();
  }}
  onNo={() => (chiediRinuncia = false)}
/>

<style>
  .corpo {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--spazio-5);
    padding-top: var(--spazio-7);
    text-align: center;
  }
  .giro {
    width: var(--altezza-tocco);
    height: var(--altezza-tocco);
    border: 4px solid var(--colore-contenitore-superficie-massimo);
    border-top-color: var(--colore-primario);
    border-radius: 50%;
    animation: gira 1s linear infinite;
  }
  @keyframes gira {
    to {
      transform: rotate(1turn);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .giro {
      animation: none;
    }
  }
  .azioni {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-2);
  }
</style>
