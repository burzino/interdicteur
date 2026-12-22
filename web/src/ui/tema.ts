import type { Tema } from "../data/archivio";

const VALORE_ATTRIBUTO: Record<Tema, string> = {
  SISTEMA: "sistema",
  CHIARO: "chiaro",
  SCURO: "scuro",
  ALTO_CONTRASTO: "alto-contrasto",
};

function aggiornaMeta(): void {
  const meta = document.querySelector('meta[name="theme-color"]');
  const colore = getComputedStyle(document.documentElement).getPropertyValue("--colore-sfondo").trim();
  if (meta && colore) meta.setAttribute("content", colore);
}

let ascoltoSistema = false;

/** Imposta `data-tema` su <html> e allinea `<meta name="theme-color">` allo sfondo. */
export function applicaTema(tema: Tema): void {
  document.documentElement.setAttribute("data-tema", VALORE_ATTRIBUTO[tema]);
  aggiornaMeta();
  if (!ascoltoSistema) {
    ascoltoSistema = true;
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", aggiornaMeta);
  }
}
