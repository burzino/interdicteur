<script lang="ts">
  import { onMount } from "svelte";
  import DialogoConferma from "./ui/componenti/DialogoConferma.svelte";
  import Pagina from "./ui/componenti/Pagina.svelte";
  import Pulsante from "./ui/componenti/Pulsante.svelte";
  import { rotte, stato } from "./ui/contesto";
  import ComeSiGioca from "./ui/schermate/ComeSiGioca.svelte";
  import Configurazione from "./ui/schermate/Configurazione.svelte";
  import Fine from "./ui/schermate/Fine.svelte";
  import Home from "./ui/schermate/Home.svelte";
  import Impostazioni from "./ui/schermate/Impostazioni.svelte";
  import Pausa from "./ui/schermate/Pausa.svelte";
  import Pronti from "./ui/schermate/Pronti.svelte";
  import Riepilogo from "./ui/schermate/Riepilogo.svelte";
  import Turno from "./ui/schermate/Turno.svelte";
  import { mantieniSchermoAcceso } from "./ui/schermo";
  import { partiCaricate, riprovaCaricamento } from "./ui/riprova";
  import { t } from "./ui/testi";

  const partita = $derived(stato.partita);
  const fase = $derived(partita?.fase.tipo);

  // CA-23: schermo acceso durante conto e turno
  const inGioco = $derived(rotte.corrente === "partita" && (fase === "conto" || fase === "turno"));
  $effect(() => {
    if (inGioco) return mantieniSchermoAcceso();
  });

  onMount(() => {
    const ferma = rotte.avvia();
    // CA-11: in secondo piano il gioco si ferma e la carta sparisce
    const allaVisibilita = () => {
      if (document.visibilityState === "hidden") stato.pausa();
    };
    const allaChiusura = () => stato.pausa();
    document.addEventListener("visibilitychange", allaVisibilita);
    window.addEventListener("pagehide", allaChiusura);
    return () => {
      ferma();
      document.removeEventListener("visibilitychange", allaVisibilita);
      window.removeEventListener("pagehide", allaChiusura);
    };
  });

  let riprovando = $state(false);
  async function riprova(): Promise<void> {
    riprovando = true;
    riprovando = await riprovaCaricamento(partiCaricate(), fetch, () => location.reload());
  }

  function esci(): void {
    stato.chiediUscita = false;
    rotte.vaiAllaHome();
  }
</script>

{#if rotte.corrente === "configurazione"}
  <Configurazione />
{:else if rotte.corrente === "come-si-gioca"}
  <ComeSiGioca />
{:else if rotte.corrente === "impostazioni"}
  <Impostazioni />
{:else if rotte.corrente === "bigliettini"}
  <!-- CA-47: rete e PeerJS arrivano solo qui -->
  {#await import("./ui/schermate/bigliettini/Bigliettini.svelte")}
    <Pagina titolo={t.bigliettini} onIndietro={() => rotte.vaiAllaHome()}>
      <p role="status">{t.caricamento}</p>
    </Pagina>
  {:then { default: Bigliettini }}
    <Bigliettini />
  {:catch}
    <Pagina titolo={t.bigliettini} onIndietro={() => rotte.vaiAllaHome()}>
      <p role="alert">{riprovando ? t.caricamento : t.caricamentoFallito}</p>
      {#snippet piede()}
        <Pulsante disabilitato={riprovando} onClick={() => void riprova()}>{t.riprova}</Pulsante>
      {/snippet}
    </Pagina>
  {/await}
{:else if rotte.corrente === "partita" && partita}
  {#if partita.fase.tipo === "pronti" || partita.fase.tipo === "conto"}
    <Pronti {partita} />
  {:else if partita.fase.tipo === "turno"}
    <Turno {partita} fase={partita.fase} />
  {:else if partita.fase.tipo === "pausa"}
    <Pausa {partita} />
  {:else if partita.fase.tipo === "riepilogo"}
    <Riepilogo {partita} fase={partita.fase} />
  {:else}
    <Fine {partita} />
  {/if}
{:else}
  <Home />
{/if}

<DialogoConferma
  aperto={stato.chiediUscita}
  titolo={t.esciTitolo}
  messaggio={t.esciMessaggio}
  etichettaSi={t.esciConferma}
  etichettaNo={t.esciResta}
  onSi={esci}
  onNo={() => (stato.chiediUscita = false)}
/>
