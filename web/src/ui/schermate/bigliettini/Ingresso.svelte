<script lang="ts">
  import type { Opzioni } from "../../../bigliettini/modelli";
  import { ripulisci } from "../../../bigliettini/scrittura";
  import { MAX_NOME } from "../../../gioco/modelli";
  import { codiceValido, normalizzaCodice } from "../../../rete/codice";
  import CampoTesto from "../../componenti/CampoTesto.svelte";
  import DialogoConferma from "../../componenti/DialogoConferma.svelte";
  import Pagina from "../../componenti/Pagina.svelte";
  import Pulsante from "../../componenti/Pulsante.svelte";
  import Selettore from "../../componenti/Selettore.svelte";
  import { rotte } from "../../contesto";
  import { t } from "../../testi";
  import { AVVISO, tb } from "../../testiBigliettini";
  import { allaHome, stanza } from "./contesto";
  import SceltaOpzioni from "./SceltaOpzioni.svelte";

  let scelta = $state(rotte.codice || !stanza.sonoHost ? "unisciti" : "crea");
  // dal link d'invito o dall'ultimo tentativo, poi libero
  let codice = $derived(rotte.codice);
  let nome = $state(stanza.archivio.leggiNome());
  let opzioni = $state.raw<Opzioni>(stanza.opzioni);
  let chiediNuova = $state(false);

  const salvata = stanza.archivio.leggiStanza()?.codice;
  const pronto = $derived(
    stanza.supportata && ripulisci(nome) !== "" && (scelta === "crea" || codiceValido(codice)),
  );

  function vai(): void {
    if (!pronto) return;
    if (scelta === "unisciti") stanza.unisciti(codice, ripulisci(nome));
    else if (salvata !== undefined) chiediNuova = true;
    else stanza.crea(ripulisci(nome), opzioni);
  }
</script>

<Pagina titolo={t.bigliettini} onIndietro={allaHome}>
  <form
    id="ingresso"
    onsubmit={(e) => {
      e.preventDefault();
      vai();
    }}
  >
    {#if stanza.avviso !== null}
      <p class="avviso" role="alert">{AVVISO[stanza.avviso]}</p>
    {/if}
    <Selettore
      etichetta={tb.cosaFare}
      opzioni={[
        { valore: "unisciti", etichetta: tb.unisciti },
        { valore: "crea", etichetta: tb.creaStanza },
      ]}
      valore={scelta}
      onCambia={(v) => (scelta = v)}
    />
    <CampoTesto etichetta={tb.nome} maxLunghezza={MAX_NOME} valore={nome} onCambia={(v) => (nome = v)} />
    {#if scelta === "unisciti"}
      <div class="codice">
        <CampoTesto
          etichetta={tb.codice}
          segnaposto="ABC234"
          valore={codice}
          filtro={normalizzaCodice}
          onCambia={(v) => (codice = v)}
        />
      </div>
      <p class="aiuto">{tb.codiceAiuto}</p>
    {:else}
      <SceltaOpzioni {opzioni} onCambia={(o) => (opzioni = o)} />
    {/if}
    <p class="aiuto">{tb.serveRete}</p>
    <!-- invio dalla tastiera del telefono -->
    <button type="submit" hidden aria-hidden="true" tabindex="-1"></button>
  </form>
  {#snippet piede()}
    <Pulsante disabilitato={!pronto} onClick={vai}>{scelta === "crea" ? tb.creaStanza : tb.entra}</Pulsante>
  {/snippet}
</Pagina>

<DialogoConferma
  aperto={chiediNuova}
  titolo={tb.stanzaSalvataTitolo}
  messaggio={tb.stanzaSalvataMessaggio(salvata ?? "")}
  etichettaSi={tb.creaStanza}
  etichettaNo={t.annulla}
  onSi={() => {
    chiediNuova = false;
    stanza.crea(ripulisci(nome), opzioni);
  }}
  onNo={() => (chiediNuova = false)}
/>

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-4);
  }
  .avviso {
    padding: var(--spazio-3) var(--spazio-4);
    border: var(--spessore-contorno) solid var(--colore-errore);
    border-radius: var(--raggio-l);
    background: var(--colore-contenitore-errore);
    color: var(--colore-su-contenitore-errore);
  }
  .codice :global(input) {
    font: var(--testo-titolo-schermata);
    letter-spacing: 0.2em;
    text-transform: uppercase;
  }
  .aiuto {
    font: var(--testo-corpo-piccolo);
    color: var(--colore-su-superficie-variante);
  }
  .codice + .aiuto {
    margin-top: calc(-1 * var(--spazio-3));
  }
</style>
