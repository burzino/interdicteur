<script lang="ts">
  import Pagina from "../componenti/Pagina.svelte";
  import Selettore from "../componenti/Selettore.svelte";
  import { rotte } from "../contesto";
  import { REGOLE, REGOLE_BIGLIETTINI, t } from "../testi";

  let modalita = $state("classica");
</script>

<Pagina titolo={t.comeSiGioca} onIndietro={() => rotte.vaiAllaHome()}>
  <div class="regole">
    <Selettore
      etichetta={t.modalita}
      opzioni={[
        { valore: "classica", etichetta: t.classica },
        { valore: "bigliettini", etichetta: t.bigliettini },
      ]}
      valore={modalita}
      onCambia={(v) => (modalita = v)}
    />
    {#each modalita === "classica" ? REGOLE : REGOLE_BIGLIETTINI as [titolo, testo] (titolo)}
      <section>
        <h2>{titolo}</h2>
        <p>{testo}</p>
      </section>
    {/each}
  </div>
</Pagina>

<style>
  .regole {
    display: flex;
    flex-direction: column;
    gap: var(--spazio-3);
  }
  section {
    padding: 20px;
    border: var(--spessore-contorno) solid var(--colore-bordo-livello);
    border-radius: var(--raggio-xl);
    background: var(--colore-contenitore-superficie-basso);
  }
  h2 {
    font: var(--testo-titolo-sezione);
    color: var(--colore-primario);
  }
  p {
    margin-top: var(--spazio-1);
  }
</style>
