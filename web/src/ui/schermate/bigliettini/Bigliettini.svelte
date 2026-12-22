<script lang="ts">
  import { onMount, untrack } from "svelte";
  import DialogoConferma from "../../componenti/DialogoConferma.svelte";
  import { rotte } from "../../contesto";
  import { mantieniSchermoAcceso } from "../../schermo";
  import { t } from "../../testi";
  import { tb } from "../../testiBigliettini";
  import Attesa from "./Attesa.svelte";
  import { allaHome, stanza } from "./contesto";
  import Fine from "./Fine.svelte";
  import Ingresso from "./Ingresso.svelte";
  import Lobby from "./Lobby.svelte";
  import Riepilogo from "./Riepilogo.svelte";
  import Scrittura from "./Scrittura.svelte";
  import Tavolo from "./Tavolo.svelte";
  import Turno from "./Turno.svelte";

  const vista = $derived(stanza.vista);
  const partita = $derived(vista?.partita);

  // Ricaricamento o "Rientra": il codice nell'indirizzo e' quello di una stanza salvata
  $effect(() => {
    const { codice } = rotte;
    untrack(() => stanza.apri(codice));
  });

  // CA-48: schermo acceso per tutti, per tutto il tempo nella stanza
  const inStanza = $derived(stanza.collegamento !== null);
  $effect(() => {
    if (inStanza) return mantieniSchermoAcceso();
  });

  onMount(() => {
    const allaVisibilita = () => (document.visibilityState === "hidden" ? stanza.sospendi() : stanza.risveglia());
    const sospendi = () => stanza.sospendi();
    const risveglia = () => stanza.risveglia();
    document.addEventListener("visibilitychange", allaVisibilita);
    window.addEventListener("pagehide", sospendi);
    window.addEventListener("pageshow", risveglia);
    window.addEventListener("online", risveglia);
    rotte.guardia = () => {
      if (stanza.collegamento === "attivo") {
        stanza.chiediUscita = true;
        return true;
      }
      stanza.lascia();
      return false;
    };
    return () => {
      stanza.scordaAvviso();
      rotte.guardia = null;
      document.removeEventListener("visibilitychange", allaVisibilita);
      window.removeEventListener("pagehide", sospendi);
      window.removeEventListener("pageshow", risveglia);
      window.removeEventListener("online", risveglia);
    };
  });

  const messaggioUscita = $derived(
    stanza.sonoHost ? tb.esciHostMessaggio : partita && partita.fase !== "fine" ? tb.esciPartita : tb.esciLobby,
  );
</script>

{#if stanza.collegamento === null}
  <Ingresso />
{:else if stanza.collegamento !== "attivo" || !vista}
  <Attesa />
{:else if !partita}
  {#if vista.fase === "lobby"}
    <Lobby {vista} />
  {:else}
    <Scrittura {vista} />
  {/if}
{:else if partita.fase === "fine"}
  <Fine {vista} {partita} />
{:else if partita.mano}
  <Turno {partita} mano={partita.mano} />
{:else if partita.riepilogo}
  <Riepilogo {vista} {partita} riepilogo={partita.riepilogo} />
{:else}
  <Tavolo {vista} {partita} />
{/if}

<DialogoConferma
  aperto={stanza.chiediUscita}
  titolo={stanza.sonoHost ? tb.esciHostTitolo : tb.esciTitolo}
  messaggio={messaggioUscita}
  etichettaSi={stanza.sonoHost ? tb.chiudiStanza : t.esciConferma}
  etichettaNo={t.esciResta}
  onSi={() => {
    stanza.esci();
    allaHome();
  }}
  onNo={() => (stanza.chiediUscita = false)}
/>
