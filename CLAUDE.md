# CLAUDE.md

Rispondi in italiano; anche codice, commenti e interfaccia sono in italiano. Avvio e comandi: `README.md`. Regole del gioco, decisioni (D1…) e criteri (CA-01…): `docs/specifiche.md`, fonte di verità per il comportamento. Avanzamento: `STATO.md`.

```bash
npx vitest run src/gioco/partita.test.ts   # un file
npx vitest run -t "CA-17"                  # i test che citano un CA
```

## Architettura (`web/src/`)

Dipendenze: `ui/` → `rete/` → `bigliettini/` → `gioco/`, e `ui/` → `data/` → `gioco/`. `rete/` usa da `data/` solo la lettura controllata e lo storage. Le due modalità non condividono modelli: solo caso, attese anti-tocco, `normalizza` e componenti.

- `gioco/`: logica pura, senza DOM né storage. `partita.ts` è la macchina a stati (`pronti → conto → turno ⇄ pausa → riepilogo → pronti | fine`); `creaMotore` riceve orologio, caso e carte. Un'azione non ammessa restituisce **la stessa** sessione: `StatoApp` se ne accorge per riferimento.
- `bigliettini/`: logica pura della seconda modalità, stessa convenzione. `partita.ts` è `pronti → turno ⇄ pausa → riepilogo → pronti | fine`.
- `rete/`: `contratto.ts` (tipi), `validazione.ts` (rilegge ogni messaggio), `stanza.ts` (host, puro: `gestisci` per i messaggi, `comanda` per i comandi dell'host, `vistaDi` per ciò che esce), `host.ts` e `ospite.ts` (timer, battito, rientri, salvataggi), `trasporto.ts` (interfaccia), `retePeer.ts` (PeerJS), `finta.ts` (per i test).
- `data/`: `carte.json`, `lettura.ts` (lettori controllati) e `archivio.ts` (localStorage, chiavi `interdicteur.*`; il dominio è condiviso con gli altri giochi).
- `ui/`: `stato.svelte.ts` collega motore, archivio, timer ed effetti; `rotte.svelte.ts` gestisce hash e tasto Indietro; le schermate leggono `contesto.ts` e non contengono regole. Per Bigliettini: `stanza.svelte.ts` e `schermate/bigliettini/`, con un suo `contesto.ts`.

## Invarianti

- Il tempo è sempre `fine − adesso`. L'intervallo serve solo a ridisegnare.
- Si salvano solo fasi ferme (`congela`): un turno salvato è una pausa.
- Ogni fase con pulsanti ha `da`, l'istante in cui è comparsa: serve a ignorare i tocchi accidentali (D11).
- Se cambia la forma di `Partita`, aumenta `FORMATO_PARTITA`.
- Se cambi, sposti o togli carte in `carte.json`, aumenta `versione`: le partite salvate con la versione vecchia si scartano. Gli id non si riusano per altre parole.
- La chiave e il formato di `interdicteur.aspetto` sono letti anche dallo script in `index.html`.

### Bigliettini

- **Segretezza (CA-38)**: il testo di un bigliettino esce solo da `vistaDi` (`miei`, `mano`, `riepilogo`). Se aggiungi un campo alla vista, il test sui messaggi deve continuare a coprirlo.
- **PeerJS (CA-47)**: `retePeer.ts` si importa solo da `schermate/bigliettini/contesto.ts`, che arriva con `import()`. Il pezzo è escluso dal precache in `vite.config.ts`: se rinomini `Bigliettini.svelte`, aggiorna `globIgnores`.
- Un comando dell'host non diventa mai un messaggio: dalla rete chiunque potrebbe inviarlo.
- Un messaggio incompatibile con le versioni precedenti fa aumentare `PROTOCOLLO`; una nuova forma di `Stanza`, `FORMATO_STANZA`.
- Il numero di turno cresce sempre, anche con la rivincita: è ciò che scarta i messaggi in ritardo.

## Convenzioni

- Design di Imposteur: `tema.css` ha i suoi token, copiati. Non aggiungerne di nuovi.
- Carte scritte da zero, mai copiate da giochi in commercio, e senza i nomi di quei giochi nell'app. Le vietate sono i suggerimenti più ovvi, non derivati della parola (già vietati dalle regole).
- Nei test usa `gioco/fixture.ts` (`banco()`), con orologio a mano e caso con seme.
