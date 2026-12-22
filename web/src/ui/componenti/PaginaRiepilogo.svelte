<script lang="ts">
  import type { Esito } from "../../gioco/modelli";
  import { conSegno, t } from "../testi";
  import Pagina from "./Pagina.svelte";
  import Pulsante from "./Pulsante.svelte";
  import SceltaEsito from "./SceltaEsito.svelte";

  /** Esiti del turno da correggere e confermare, comune alle due modalita'. */
  interface Props {
    squadra: string;
    righe: readonly { testo: string; esito: Esito; punti: number }[];
    /** In mano allo scadere: vale 0 e non si corregge. */
    scaduto: string | null;
    /** Punti del turno. */
    punti: number;
    vuoto: string;
    etichette: Record<Esito, string>;
    onEsci: () => void;
    onCorreggi: (indice: number, esito: Esito) => void;
    onConferma: () => void;
  }
  let { squadra, righe, scaduto, punti, vuoto, etichette, onEsci, onCorreggi, onConferma }: Props = $props();
</script>

<Pagina titolo={t.riepilogo} onHome={onEsci} etichettaHome={t.esci}>
  <p class="squadra">{squadra}</p>
  <p class="aiuto">{righe.length > 0 ? t.riepilogoAiuto : vuoto}</p>
  <ul>
    {#each righe as r, i (i)}
      <li>
        <span class="testi">
          <span class="parola">{r.testo}</span>
          <span class="esito">{etichette[r.esito]} · {conSegno(r.punti)}</span>
        </span>
        <SceltaEsito valore={r.esito} {etichette} etichetta={t.esitoDi(r.testo)} onCambia={(e) => onCorreggi(i, e)} />
      </li>
    {/each}
    {#if scaduto !== null}
      <li>
        <span class="testi">
          <span class="parola">{scaduto}</span>
          <span class="esito">{t.tempoScaduto} · 0</span>
        </span>
      </li>
    {/if}
  </ul>
  {#snippet piede()}
    <p class="totale" aria-live="polite">
      <span>{t.puntiDelTurno}</span><strong>{conSegno(punti)}</strong>
    </p>
    <Pulsante onClick={onConferma}>{t.conferma}</Pulsante>
  {/snippet}
</Pagina>

<style>
  .squadra {
    font: var(--testo-titolo-sezione);
    overflow-wrap: anywhere;
  }
  .aiuto {
    font: var(--testo-corpo-piccolo);
    color: var(--colore-su-superficie-variante);
  }
  ul {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: var(--spazio-3) 0 0;
    padding: 0;
    overflow: hidden;
    border: var(--spessore-contorno) solid var(--colore-bordo-livello);
    border-radius: var(--raggio-xl);
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spazio-3);
    min-height: 64px;
    padding: var(--spazio-2) var(--spazio-3) var(--spazio-2) var(--spazio-4);
    background: var(--colore-contenitore-superficie-basso);
  }
  .testi {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .parola {
    font: var(--testo-titolo);
    overflow-wrap: anywhere;
  }
  .esito {
    font: var(--testo-corpo-piccolo);
    color: var(--colore-su-superficie-variante);
  }
  .totale {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: var(--spazio-3);
    font: var(--testo-titolo);
  }
  .totale strong {
    font: var(--testo-titolo-schermata);
    color: var(--colore-primario);
  }
</style>
