<script lang="ts">
  import QRCode from "qrcode";
  import { tb } from "../../testiBigliettini";

  let { testo }: { testo: string } = $props();

  /** Margine chiaro previsto dallo standard. */
  const MARGINE = 4;
  const moduli = $derived(QRCode.create(testo, { errorCorrectionLevel: "M" }).modules);
  const lato = $derived(moduli.size + 2 * MARGINE);
  const tracciato = $derived.by(() => {
    let d = "";
    for (let y = 0; y < moduli.size; y++) {
      for (let x = 0; x < moduli.size; x++) {
        if (moduli.get(y, x)) d += `M${x + MARGINE} ${y + MARGINE}h1v1h-1z`;
      }
    }
    return d;
  });
</script>

<!-- nero su bianco in ogni tema: molti lettori non riconoscono i codici invertiti -->
<svg viewBox="0 0 {lato} {lato}" role="img" aria-label={tb.qr} shape-rendering="crispEdges">
  <rect width={lato} height={lato} fill="#fff" />
  <path d={tracciato} fill="#000" />
</svg>

<style>
  svg {
    display: block;
    width: 180px;
    height: 180px;
    margin: 0 auto;
    border-radius: var(--raggio-m);
  }
</style>
