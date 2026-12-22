<script lang="ts">
  import { untrack } from "svelte";
  import { MAX_TESTO } from "../../../bigliettini/modelli";
  import { erroriConsegna, type ErroreTesto } from "../../../bigliettini/scrittura";
  import type { Vista } from "../../../rete/contratto";
  import { blocco } from "../../../rete/stanza";
  import CampoTesto from "../../componenti/CampoTesto.svelte";
  import DialogoConferma from "../../componenti/DialogoConferma.svelte";
  import Pagina from "../../componenti/Pagina.svelte";
  import Pulsante from "../../componenti/Pulsante.svelte";
  import Scheda from "../../componenti/Scheda.svelte";
  import { t } from "../../testi";
  import { BLOCCO, ERRORE_TESTO, tb } from "../../testiBigliettini";
  import { stanza } from "./contesto";
  import Rimuovi from "./Rimuovi.svelte";

  let { vista }: { vista: Vista } = $props();

  let testi = $state.raw<string[]>(
    untrack(() => {
      const salvati = vista.miei ?? stanza.archivio.leggiBozza(vista.codice);
      return Array.from({ length: vista.opzioni.aTesta }, (_, i) => salvati[i] ?? "");
    }),
  );
  /** Errori visti qui prima di inviare, poi quelli dell'host. Riscrivendo un campo il suo sparisce. */
  let locali = $state.raw<readonly ErroreTesto[]>([]);
  let corretti = $state.raw<readonly number[]>([]);
  const errori = $derived(
    [...locali, ...stanza.erroriConsegna].filter((e) => !corretti.includes(e.indice)),
  );

  const consegnati = $derived(vista.giocatori.filter((g) => g.consegnato).length);
  const mancano = $derived(vista.giocatori.filter((g) => !g.consegnato));
  const fermo = $derived(blocco(vista));
  let chiediAvvio = $state(false);

  function erroreDi(indice: number): string | undefined {
    const e = errori.find((x) => x.indice === indice);
    return e && ERRORE_TESTO[e.motivo];
  }

  function scrivi(indice: number, testo: string): void {
    testi = testi.map((x, i) => (i === indice ? testo : x));
    corretti = [...corretti, indice];
    stanza.archivio.salvaBozza({ codice: vista.codice, testi });
  }

  function consegna(): void {
    corretti = [];
    locali = erroriConsegna(testi, []);
    if (locali.length === 0) stanza.invia({ tipo: "consegna", testi });
  }

  function avvia(): void {
    if (mancano.length > 0) chiediAvvio = true;
    else stanza.comanda({ tipo: "avviaPartita", ancheSenza: false });
  }
</script>

<Pagina
  titolo={vista.miei ? tb.consegnati : tb.scrivi}
  onHome={() => (stanza.chiediUscita = true)}
  etichettaHome={tb.esci}
>
  <div class="schede">
    {#if vista.opzioni.tema}<p class="tema">{tb.temaDi(vista.opzioni.tema)}</p>{/if}
    {#if vista.miei}
      <p class="nota">{tb.consegnatiAiuto}</p>
      <ul class="miei">
        {#each vista.miei as testo, i (i)}<li>{testo}</li>{/each}
      </ul>
    {:else}
      <form
        onsubmit={(e) => {
          e.preventDefault();
          consegna();
        }}
      >
        {#each testi as testo, i (i)}
          <CampoTesto
            etichetta={tb.bigliettino(i + 1)}
            maxLunghezza={MAX_TESTO}
            valore={testo}
            errore={erroreDi(i)}
            onCambia={(v) => scrivi(i, v)}
          />
        {/each}
        <button type="submit" hidden aria-hidden="true" tabindex="-1"></button>
      </form>
    {/if}

    <Scheda titolo={tb.chiHaConsegnato(consegnati, vista.giocatori.length)}>
      <ul>
        {#each vista.giocatori as g (g.id)}
          <li>
            <span class="nome">{g.nome}</span>
            <span class="nota">
              {g.consegnato ? `✓ ${tb.haConsegnato}` : g.connesso ? tb.staScrivendo : tb.nonCollegato}
            </span>
            {#if stanza.sonoHost && g.id !== vista.io && !g.consegnato}<Rimuovi giocatore={g} />{/if}
          </li>
        {/each}
      </ul>
    </Scheda>
    {#if stanza.sonoHost}
      <Pulsante variante="testo" onClick={() => stanza.comanda({ tipo: "lobby" })}>{tb.tornaLobby}</Pulsante>
    {/if}
  </div>

  {#snippet piede()}
    {#if stanza.sonoHost && vista.miei && fermo}<p class="nota fermo" role="status">{BLOCCO[fermo]}</p>{/if}
    {#if !stanza.sonoHost && vista.miei}<p class="nota fermo">{tb.attesaAvvio}</p>{/if}
    <div class="azioni">
      {#if vista.miei}
        <Pulsante variante="tonale" onClick={() => stanza.invia({ tipo: "ritira" })}>{tb.modifica}</Pulsante>
      {:else}
        <Pulsante onClick={consegna}>{tb.consegna}</Pulsante>
      {/if}
      {#if stanza.sonoHost}
        <Pulsante variante={vista.miei ? "pieno" : "tonale"} disabilitato={fermo !== null} onClick={avvia}>
          {tb.avviaPartita}
        </Pulsante>
      {/if}
    </div>
  {/snippet}
</Pagina>

<DialogoConferma
  aperto={chiediAvvio}
  titolo={tb.avviaTitolo}
  messaggio={tb.avviaMessaggio(mancano.map((g) => g.nome).join(", "))}
  etichettaSi={tb.avviaSi}
  etichettaNo={t.annulla}
  onSi={() => {
    chiediAvvio = false;
    stanza.comanda({ tipo: "avviaPartita", ancheSenza: true });
  }}
  onNo={() => (chiediAvvio = false)}
/>

<style>
  .schede,
  form {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-3);
  }
  .tema {
    font: var(--testo-titolo);
    color: var(--colore-primario);
    overflow-wrap: anywhere;
  }
  .nota {
    font: var(--testo-corpo-piccolo);
    color: var(--colore-su-superficie-variante);
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--spazio-3);
    min-height: var(--altezza-tocco);
  }
  .nome {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .miei {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-2);
  }
  .miei li {
    padding: var(--spazio-2) var(--spazio-4);
    border: var(--spessore-contorno) solid var(--colore-bordo-livello);
    border-radius: var(--raggio-l);
    background: var(--colore-contenitore-superficie-alto);
    font: var(--testo-titolo);
    overflow-wrap: anywhere;
  }
  .fermo {
    margin-bottom: var(--spazio-2);
    text-align: center;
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
