import { expect, it, vi } from "vitest";
import { riprovaCaricamento } from "./riprova";

it("riscarica ogni parte saltando la cache, poi ricarica la pagina", async () => {
  const passi: string[] = [];
  const scarica = vi.fn(async (u: unknown, o?: RequestInit) => {
    passi.push(`${String(u)} ${o?.cache}`);
    return new Response(null, { status: 503 }); // anche un errore del server va tolto dalla cache
  });
  expect(await riprovaCaricamento(["a.js", "b.css"], scarica, () => void passi.push("pagina"))).toBe(true);
  expect(passi).toEqual(["a.js reload", "b.css reload", "pagina"]);
});

it("senza rete non ricarica: resta il messaggio", async () => {
  const ricarica = vi.fn();
  expect(await riprovaCaricamento(["a.js"], () => Promise.reject(new TypeError()), ricarica)).toBe(false);
  expect(ricarica).not.toHaveBeenCalled();
});
