<script lang="ts">
  import { TEMI } from "../../data/archivio";
  import Interruttore from "../componenti/Interruttore.svelte";
  import Pagina from "../componenti/Pagina.svelte";
  import Scheda from "../componenti/Scheda.svelte";
  import Selettore from "../componenti/Selettore.svelte";
  import { rotte, stato } from "../contesto";
  import { applicaTema } from "../tema";
  import { t } from "../testi";

  const opzioniTema = TEMI.map((x) => ({ valore: x, etichetta: t.temi[x] }));

  function cambiaTema(v: string): void {
    const tema = TEMI.find((x) => x === v);
    if (!tema) return;
    stato.cambiaAspetto({ tema });
    applicaTema(tema);
  }
</script>

<Pagina titolo={t.impostazioni} onIndietro={() => rotte.vaiAllaHome()}>
  <div class="schede">
    <Scheda titolo={t.tema}>
      <Selettore etichetta={t.tema} opzioni={opzioniTema} valore={stato.aspetto.tema} onCambia={cambiaTema} colonne={2} />
    </Scheda>
    <Scheda titolo={t.avvisi}>
      <Interruttore
        etichetta={t.suoni}
        descrizione={t.suoniDescrizione}
        valore={stato.aspetto.suoni}
        onCambia={(suoni) => stato.cambiaAspetto({ suoni })}
      />
      <Interruttore
        etichetta={t.vibrazione}
        descrizione={t.vibrazioneDescrizione}
        valore={stato.aspetto.vibrazione}
        onCambia={(vibrazione) => stato.cambiaAspetto({ vibrazione })}
      />
    </Scheda>
  </div>
</Pagina>

<style>
  .schede {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-3);
  }
</style>
