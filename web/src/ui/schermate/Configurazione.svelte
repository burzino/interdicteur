<script lang="ts">
  import { CARTE, CATEGORIE, ID_CATEGORIE } from "../../data/carte";
  import { erroreConfigurazione, nomePredefinito, nomiDoppi } from "../../gioco/configurazione";
  import { carteRimaste } from "../../gioco/mazzo";
  import {
    DURATE,
    LIMITI_PASSA,
    MAX_GIRI,
    MAX_NOME,
    MAX_SQUADRE,
    MIN_GIRI,
    MIN_SQUADRE,
    type Configurazione,
  } from "../../gioco/modelli";
  import Bollo from "../componenti/Bollo.svelte";
  import CampoTesto from "../componenti/CampoTesto.svelte";
  import Contatore from "../componenti/Contatore.svelte";
  import Interruttore from "../componenti/Interruttore.svelte";
  import Pagina from "../componenti/Pagina.svelte";
  import Pulsante from "../componenti/Pulsante.svelte";
  import Scheda from "../componenti/Scheda.svelte";
  import Selettore from "../componenti/Selettore.svelte";
  import { rotte, stato } from "../contesto";
  import { t } from "../testi";

  // I nomi predefiniti restano segnaposto: il campo vuoto si riempie senza dover cancellare.
  let config = $state.raw<Configurazione>({
    ...stato.config,
    squadre: stato.config.squadre.map((s, i) => (s === nomePredefinito(i) ? "" : s)),
  });
  const cambia = (modifica: Partial<Configurazione>) => (config = { ...config, ...modifica });

  const errore = $derived(erroreConfigurazione(config));
  const doppi = $derived(nomiDoppi(config.squadre));
  const mazzo = $derived(carteRimaste(CARTE, config.categorie, stato.usate));

  const opzioniDurata = DURATE.map((d) => ({ valore: `${d}`, etichetta: t.secondi(d) }));
  const opzioniPassa = LIMITI_PASSA.map((p) =>
    p === null ? { valore: "null", etichetta: "∞", lettura: t.illimitati } : { valore: `${p}`, etichetta: `${p}` },
  );

  function cambiaCategoria(id: string, scelta: boolean): void {
    cambia({ categorie: ID_CATEGORIE.filter((c) => (c === id ? scelta : config.categorie.includes(c))) });
  }

  function inizia(): void {
    if (errore !== null) return;
    stato.nuovaPartita(config);
    rotte.vai("partita");
  }
</script>

<Pagina titolo={t.configTitolo} onIndietro={() => rotte.vaiAllaHome()}>
  <div class="schede">
    <Scheda titolo={t.squadre}>
      {#each config.squadre as nome, i (i)}
        <div class="squadra">
          <Bollo squadra={i} />
          <div class="campo">
            <CampoTesto
              etichetta={t.nomeSquadra(i + 1)}
              segnaposto={nomePredefinito(i)}
              maxLunghezza={MAX_NOME}
              valore={nome}
              errore={doppi.includes(i) ? t.nomeDoppio : undefined}
              onCambia={(v) => cambia({ squadre: config.squadre.map((s, k) => (k === i ? v : s)) })}
            />
          </div>
          {#if config.squadre.length > MIN_SQUADRE}
            <button
              type="button"
              class="rimuovi"
              aria-label={t.rimuoviSquadra(i + 1)}
              onclick={() => cambia({ squadre: config.squadre.filter((_, k) => k !== i) })}
            >
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
                <path
                  fill="currentColor"
                  d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                />
              </svg>
            </button>
          {/if}
        </div>
      {/each}
      <div class="aggiungi">
        <Pulsante
          variante="testo"
          disabilitato={config.squadre.length >= MAX_SQUADRE}
          onClick={() => cambia({ squadre: [...config.squadre, ""] })}
        >
          {config.squadre.length >= MAX_SQUADRE ? t.massimoSquadre : t.aggiungiSquadra}
        </Pulsante>
      </div>
    </Scheda>

    <Scheda titolo={t.durata}>
      <Selettore
        etichetta={t.durata}
        opzioni={opzioniDurata}
        valore={`${config.durata}`}
        onCambia={(v) => cambia({ durata: DURATE.find((d) => `${d}` === v) })}
      />
    </Scheda>

    <Contatore etichetta={t.giri} valore={config.giri} min={MIN_GIRI} max={MAX_GIRI} onCambia={(giri) => cambia({ giri })} />

    <Scheda titolo={t.passaPerTurno}>
      <Selettore
        etichetta={t.passaPerTurno}
        opzioni={opzioniPassa}
        valore={`${config.passa}`}
        onCambia={(v) => cambia({ passa: LIMITI_PASSA.find((p) => `${p}` === v) })}
      />
    </Scheda>

    <Scheda titolo={t.penalita}>
      <Interruttore
        etichetta={t.penalitaDescrizione}
        valore={config.penalita}
        onCambia={(penalita) => cambia({ penalita })}
      />
    </Scheda>

    <Scheda titolo={t.categorie}>
      <div class="scelta-rapida">
        <Pulsante variante="tonale" onClick={() => cambia({ categorie: ID_CATEGORIE })}>{t.tutte}</Pulsante>
        <Pulsante variante="contorno" onClick={() => cambia({ categorie: [] })}>{t.nessuna}</Pulsante>
      </div>
      <div class="categorie">
        {#each CATEGORIE as c (c.id)}
          <label>
            <input
              type="checkbox"
              checked={config.categorie.includes(c.id)}
              onchange={(e) => cambiaCategoria(c.id, e.currentTarget.checked)}
            />
            <span>{c.nome}</span>
          </label>
        {/each}
      </div>
      <p class="nota" aria-live="polite">{t.carteRimaste(mazzo.rimaste, mazzo.totali)}</p>
    </Scheda>
  </div>

  {#snippet piede()}
    {#if errore === "nomi-doppi" || errore === "nessuna-categoria"}
      <p class="errore" role="alert">{errore === "nomi-doppi" ? t.nomeDoppio : t.nessunaCategoria}</p>
    {/if}
    <Pulsante disabilitato={errore !== null} onClick={inizia}>{t.iniziaPartita}</Pulsante>
  {/snippet}
</Pagina>

<style>
  .schede {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-3);
  }
  .squadra {
    display: flex;
    align-items: flex-start;
    gap: var(--spazio-3);
  }
  /* bollo e "x" allineati al campo, sotto l'etichetta da 16 + 4 px */
  .squadra :global(.bollo) {
    margin-top: 24px;
  }
  .campo {
    flex: 1;
    min-width: 0;
  }
  .rimuovi {
    flex: none;
    display: grid;
    place-items: center;
    width: var(--altezza-tocco);
    height: var(--altezza-tocco);
    margin: 20px calc(-1 * var(--spazio-2)) 0;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--colore-su-superficie-variante);
    cursor: pointer;
  }
  .rimuovi:active {
    background: color-mix(in srgb, currentColor 18%, transparent);
  }
  .aggiungi {
    margin-bottom: calc(-1 * var(--spazio-2));
  }
  .scelta-rapida {
    display: flex;
    gap: var(--spazio-2);
  }
  .scelta-rapida :global(.pulsante) {
    min-height: var(--altezza-tocco);
  }
  .categorie {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
  .categorie label {
    display: flex;
    align-items: center;
    gap: var(--spazio-3);
    min-height: var(--altezza-tocco);
    cursor: pointer;
  }
  .nota {
    font: var(--testo-corpo-piccolo);
    color: var(--colore-su-superficie-variante);
  }
  .errore {
    margin-bottom: var(--spazio-2);
    text-align: center;
    font: var(--testo-corpo-piccolo);
    color: var(--colore-errore);
  }
</style>
