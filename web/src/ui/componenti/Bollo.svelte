<script lang="ts">
  /** Cerchio con il numero della squadra, nei colori dei giocatori di Imposteur. */
  let { squadra, grande = false }: { squadra: number; grande?: boolean } = $props();

  const COLORI = [4, 0, 6, 2]; // blu, rosso, verde, viola
</script>

<span class={["bollo", { grande }]} style:background="var(--colore-avatar-{COLORI[squadra]})" aria-hidden="true">
  {squadra + 1}
</span>

<style>
  .bollo {
    flex: none;
    display: grid;
    place-items: center;
    width: var(--misura-avatar-riga);
    height: var(--misura-avatar-riga);
    border-radius: 50%;
    color: var(--colore-su-avatar);
    font: var(--testo-titolo);
    font-weight: 700;
  }
  .grande {
    width: var(--misura-avatar-grande);
    height: var(--misura-avatar-grande);
    font: var(--testo-nome-grande);
  }
</style>
