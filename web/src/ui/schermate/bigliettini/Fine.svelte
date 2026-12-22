<script lang="ts">
  import { classificaFinale } from "../../../bigliettini/partita";
  import { nomePredefinito } from "../../../gioco/configurazione";
  import type { Vista, VistaPartita } from "../../../rete/contratto";
  import Bollo from "../../componenti/Bollo.svelte";
  import Pagina from "../../componenti/Pagina.svelte";
  import Pulsante from "../../componenti/Pulsante.svelte";
  import RigaSquadra from "../../componenti/RigaSquadra.svelte";
  import { numero, t } from "../../testi";
  import { MANCHE_TESTI, tb } from "../../testiBigliettini";
  import { stanza } from "./contesto";

  let { vista, partita }: { vista: Vista; partita: VistaPartita } = $props();

  const righe = $derived(classificaFinale(partita.punti));
  const vincitori = $derived(righe.filter((r) => r.posizione === 1));
  const membri = (s: number) =>
    vista.giocatori.filter((g) => g.squadra === s).map((g) => g.nome).join(", ");
</script>

<Pagina titolo={t.fine} onHome={() => (stanza.chiediUscita = true)} etichettaHome={tb.esci}>
  <div class="vincitori">
    <div class="bolli">
      {#each vincitori as v (v.squadra)}<Bollo squadra={v.squadra} grande />{/each}
    </div>
    <p>{vincitori.length > 1 ? tb.vincono : t.vince}</p>
    <h2>
      {#each vincitori as v, i (v.squadra)}
        <span>{nomePredefinito(v.squadra)}{i < vincitori.length - 1 ? "," : ""}</span>{" "}
      {/each}
    </h2>
  </div>
  <ol aria-label={t.classifica}>
    {#each righe as r (r.squadra)}
      <RigaSquadra
        squadra={r.squadra}
        nome={nomePredefinito(r.squadra)}
        nota={membri(r.squadra)}
        valore={numero(r.punti)}
        evidenza={r.posizione === 1}
        posizione={r.posizione}
      />
    {/each}
  </ol>
  <table>
    <caption>{tb.perManche}</caption>
    <thead>
      <tr>
        <th scope="col">{tb.squadra}</th>
        {#each vista.opzioni.manche as m (m)}<th scope="col">{MANCHE_TESTI[m].nome}</th>{/each}
        <th scope="col">{tb.totale}</th>
      </tr>
    </thead>
    <tbody>
      {#each righe as r (r.squadra)}
        <tr>
          <th scope="row">{r.squadra + 1}</th>
          {#each partita.punti as m, i (i)}<td>{numero(m[r.squadra])}</td>{/each}
          <td class="totale">{numero(r.punti)}</td>
        </tr>
      {/each}
    </tbody>
  </table>
  {#snippet piede()}
    {#if stanza.sonoHost}
      <div class="azioni">
        <Pulsante onClick={() => stanza.comanda({ tipo: "rivincita" })}>{t.rivincita}</Pulsante>
        <Pulsante variante="tonale" onClick={() => stanza.comanda({ tipo: "lobby" })}>{tb.tornaLobby}</Pulsante>
      </div>
    {:else}
      <p class="nota">{tb.attesaRivincita}</p>
    {/if}
  {/snippet}
</Pagina>

<style>
  .vincitori {
    padding-bottom: var(--spazio-4);
    text-align: center;
  }
  .bolli {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--spazio-2);
  }
  .vincitori p {
    margin-top: var(--spazio-3);
    color: var(--colore-su-superficie-variante);
  }
  h2 {
    font: var(--testo-nome-grande);
    font-size: min(2.25rem, 11vw); /* "Squadra 1" intero anche con il testo molto ingrandito */
    color: var(--colore-primario);
  }
  /* a capo tra una squadra e l'altra; dentro un nome solo se non entra nello schermo */
  h2 span {
    display: inline-block;
    max-width: 100%;
    overflow-wrap: anywhere;
  }
  ol {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-2);
    margin: 0;
    padding: 0;
  }
  table {
    width: 100%;
    margin-top: var(--spazio-5);
    border-collapse: collapse;
    font: var(--testo-corpo-piccolo);
    font-size: min(0.875rem, 4.5vw); /* tre manche in larghezza anche con il testo molto ingrandito */
    font-variant-numeric: tabular-nums;
  }
  caption {
    padding-bottom: var(--spazio-2);
    text-align: left;
    font: var(--testo-etichetta);
    color: var(--colore-primario);
  }
  th,
  td {
    padding: var(--spazio-2) var(--spazio-1);
    border-bottom: 1px solid var(--colore-contorno-variante);
    text-align: center;
  }
  .totale {
    font: var(--testo-titolo);
  }
  .nota {
    text-align: center;
    font: var(--testo-corpo-piccolo);
    color: var(--colore-su-superficie-variante);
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
