/** Parti dell'app inserite nella pagina da un `import()`, riuscito o no. */
export function partiCaricate(): string[] {
  const link = document.head.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"], link[rel="stylesheet"]');
  return [...link].map((l) => l.href);
}

/**
 * Ripete un caricamento fallito. WebKit tiene in memoria anche una risposta 503 e la riusa pure dopo aver
 * ricaricato la pagina: prima si riscaricano i file saltando la cache, poi si ricarica.
 * Senza rete non ricarica e restituisce `false`: la pagina potrebbe non riaprirsi.
 */
export async function riprovaCaricamento(
  parti: readonly string[],
  scarica: typeof fetch,
  ricarica: () => void,
): Promise<boolean> {
  try {
    await Promise.all(parti.map((p) => scarica(p, { cache: "reload" })));
  } catch {
    return false;
  }
  ricarica();
  return true;
}
