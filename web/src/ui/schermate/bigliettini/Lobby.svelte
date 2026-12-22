<script lang="ts">
  import { nomePredefinito } from "../../../gioco/configurazione";
  import type { GiocatoreVista, Vista } from "../../../rete/contratto";
  import { blocco } from "../../../rete/stanza";
  import { copiaTesto } from "../../componenti/appunti";
  import Bollo from "../../componenti/Bollo.svelte";
  import Pagina from "../../componenti/Pagina.svelte";
  import Pulsante from "../../componenti/Pulsante.svelte";
  import Scheda from "../../componenti/Scheda.svelte";
  import { Rotte } from "../../rotte.svelte";
  import { t } from "../../testi";
  import { BLOCCO, riassunto, tb } from "../../testiBigliettini";
  import CodiceQr from "./CodiceQr.svelte";
  import { stanza } from "./contesto";
  import Rimuovi from "./Rimuovi.svelte";
  import SceltaOpzioni from "./SceltaOpzioni.svelte";

  let { vista }: { vista: Vista } = $props();

  const link = $derived(Rotte.invito(vista.codice));
  const io = $derived(vista.giocatori.find((g) => g.id === vista.io));
  const fermo = $derived(blocco(vista));
  const squadre = $derived(Array.from({ length: vista.opzioni.squadre }, (_, i) => i));
  const senza = $derived(vista.giocatori.filter((g) => g.squadra === null));
  const puoCondividere = typeof navigator.share === "function";

  const membriDi = (s: number) => vista.giocatori.filter((g) => g.squadra === s);

  let esitoCopia = $state("");

  async function condividi(): Promise<void> {
    if (puoCondividere) {
      try {
        await navigator.share({ title: tb.invito, url: link });
      } catch {
        // annullato
      }
      return;
    }
    esitoCopia = (await copiaTesto(link)) ? tb.copiato : tb.copiaFallita;
  }
</script>

<Pagina titolo={tb.stanza(vista.codice)} onHome={() => (stanza.chiediUscita = true)} etichettaHome={tb.esci}>
  <div class="schede">
    <section class="invito">
      <p class="codice" aria-label={[...vista.codice].join(" ")}>{vista.codice}</p>
      {#if stanza.sonoHost}<CodiceQr testo={link} />{/if}
      <Pulsante variante="tonale" onClick={() => void condividi()}>{puoCondividere ? tb.condividi : tb.copia}</Pulsante>
      <p class="nota" role="status">{esitoCopia}</p>
      {#if stanza.sonoHost}<p class="nota">{tb.tieniAperto}</p>{/if}
    </section>

    {#if senza.length > 0}
      <Scheda titolo={tb.senzaSquadra}>
        <ul>{#each senza as g (g.id)}{@render riga(g)}{/each}</ul>
      </Scheda>
    {/if}

    {#each squadre as s (s)}
      <section class="squadra" aria-label={nomePredefinito(s)}>
        <div class="testa">
          <Bollo squadra={s} />
          <h2>{nomePredefinito(s)}</h2>
          {#if io?.squadra !== s}
            <Pulsante
              variante="testo"
              ariaLabel={tb.entraIn(nomePredefinito(s))}
              onClick={() => stanza.invia({ tipo: "scegli", squadra: s })}
            >
              {tb.entraInSquadra}
            </Pulsante>
          {/if}
        </div>
        {#if membriDi(s).length > 0}
          <ul>{#each membriDi(s) as g (g.id)}{@render riga(g)}{/each}</ul>
        {:else}
          <p class="nota">{tb.vuota}</p>
        {/if}
      </section>
    {/each}

    {#if stanza.sonoHost}
      <Pulsante variante="tonale" onClick={() => stanza.comanda({ tipo: "mescola" })}>{tb.mescola}</Pulsante>
      <details>
        <summary>{tb.opzioni}<span class="nota">{riassunto(vista.opzioni)}</span></summary>
        <SceltaOpzioni opzioni={vista.opzioni} onCambia={(opzioni) => stanza.comanda({ tipo: "opzioni", opzioni })} />
      </details>
    {:else}
      <Scheda titolo={tb.opzioni}>
        <p class="nota">{riassunto(vista.opzioni)}</p>
        {#if vista.opzioni.tema}<p class="nota">{tb.temaDi(vista.opzioni.tema)}</p>{/if}
      </Scheda>
    {/if}
  </div>

  {#snippet piede()}
    {#if stanza.sonoHost}
      {#if fermo}<p class="nota fermo" role="status">{BLOCCO[fermo]}</p>{/if}
      <Pulsante disabilitato={fermo !== null} onClick={() => stanza.comanda({ tipo: "avviaScrittura" })}>
        {tb.iniziaScrittura}
      </Pulsante>
    {:else}
      <p class="nota fermo">{tb.attesaScrittura}</p>
    {/if}
  {/snippet}
</Pagina>

{#snippet riga(g: GiocatoreVista)}
  <li>
    <span class="nome">
      {g.nome}
      {#if g.id === vista.io}<span class="nota">({tb.tu})</span>{/if}
      {#if g.id === vista.host}<span class="nota">({tb.host})</span>{/if}
      {#if !g.connesso}<span class="nota">({tb.nonCollegato})</span>{/if}
    </span>
    {#if stanza.sonoHost}
      <select
        aria-label={tb.squadraDi(g.nome)}
        value={g.squadra ?? ""}
        onchange={(e) => {
          const v = e.currentTarget.value;
          stanza.comanda({ tipo: "sposta", giocatore: g.id, squadra: v === "" ? null : Number(v) });
        }}
      >
        <option value="">{tb.senzaSquadra}</option>
        {#each squadre as s (s)}<option value={s}>{nomePredefinito(s)}</option>{/each}
      </select>
      {#if g.id !== vista.io}<Rimuovi giocatore={g} />{/if}
    {/if}
  </li>
{/snippet}

<style>
  .schede {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-3);
  }
  .invito {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-3);
    text-align: center;
  }
  .codice {
    font: var(--testo-display);
    font-size: min(2.75rem, 14vw);
    letter-spacing: 0.12em;
    color: var(--colore-primario);
    user-select: all;
    -webkit-user-select: all;
  }
  .nota {
    font: var(--testo-corpo-piccolo);
    color: var(--colore-su-superficie-variante);
  }
  .invito .nota:empty {
    display: none;
  }
  .squadra,
  details {
    padding: var(--spazio-3) var(--spazio-4);
    border: var(--spessore-contorno) solid var(--colore-bordo-livello);
    border-radius: var(--raggio-xl);
    background: var(--colore-contenitore-superficie-basso);
  }
  .testa {
    display: flex;
    align-items: center;
    gap: var(--spazio-3);
    min-height: var(--altezza-tocco);
  }
  h2 {
    flex: 1;
    font: var(--testo-titolo);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  /* con il testo molto ingrandito il nome resta su una riga sua, e i comandi vanno sotto */
  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: var(--spazio-2);
    min-height: var(--altezza-tocco);
  }
  .nome {
    flex: 1 1 5rem;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  select {
    flex: none;
    max-width: 9rem;
    min-height: var(--altezza-tocco);
    padding: 0 var(--spazio-2);
    border: 1px solid var(--colore-contorno);
    border-radius: var(--raggio-s);
    background: var(--colore-contenitore-superficie-alto);
    color: var(--colore-su-superficie);
    font-size: max(16px, 1rem); /* niente zoom automatico su iOS */
  }
  summary {
    min-height: var(--altezza-tocco);
    padding: var(--spazio-2) 0;
    font: var(--testo-titolo);
    cursor: pointer;
  }
  summary .nota {
    display: block;
  }
  .fermo {
    margin-bottom: var(--spazio-2);
    text-align: center;
  }
  .fermo:last-child {
    margin-bottom: 0;
  }
</style>
