# Interdicteur - Stato

Aggiornato il 2026-12-22.

## Fatto
- **Classica** completa: logica, 360 carte in 8 categorie, interfaccia, PWA, icone.
- **Bigliettini** completa: logica, rete, interfaccia.
- Prove in Chromium sulla build, a 360×640 e 390×844, chiaro e scuro, con controllo axe (WCAG A e AA):
  - Classica (anche ad alto contrasto): partita intera con pausa, ricaricamento, correzione e doppio spareggio; riapertura offline; nessuna richiesta di rete esterna.
  - Bigliettini, broker locale, 4 contesti separati: tre manche, ricaricamento del suggeritore e dell'host, correzioni, rivincita, chiusura; errori d'ingresso, rimozione, salto, uscita e rientro; broker perso e ritrovato; app in secondo piano (simulato).
  - Bigliettini, broker pubblico, stesso computer: ingresso di 4 giocatori e inizio del turno.
- **Online** su https://burzi.eu/interdicteur/ dal 2026-12-22, con deploy automatico a ogni push su `main`. Verificati online: manifest, icone, service worker, riapertura offline, avvio di una partita Classica, ingresso in una stanza con il link d'invito.
- **Da pubblicare** (corretto in locale il 2026-12-22): codice e nome restano dopo un ingresso fallito; avviso per i browser senza WebRTC; "Riprova" efficace se Bigliettini non si carica (WebKit riusava il 503 anche ricaricando la pagina); pareggio, parole e nomi lunghi, testo al 200%.
  - Prove sulla build con telefoni emulati (Chromium e WebKit; Bigliettini solo in Chromium, perché WebKit per Windows non ha WebRTC): partite da 5 e 8, stanza da 12 e rifiuto del tredicesimo, offline, testo al 200%, orizzontale, tastiera aperta.

## Da fare
- Valutare una disposizione orizzontale per il turno della Classica: su telefoni bassi le vietate non si vedono tutte senza scorrere.
- Provare su telefoni reali:
  - **iOS (Safari e app installata)**: audio dopo il primo tocco, dopo una chiamata e con l'interruttore silenzioso; schermo acceso; assenza di vibrazione; gesto Indietro dal bordo; aree sicure.
  - **Android (Chrome e app installata)**: vibrazione, schermo acceso, tasto Indietro, blocco schermo a metà turno, icona adattiva.
  - Su entrambi: installazione, apertura in modalità aereo, leggibilità in due sullo stesso schermo.
- Provare Bigliettini su telefoni reali, in 4 e con almeno un iPhone e un Android (finora solo contesti di browser sullo stesso computer):
  1. Ingresso: uno con il QR, uno con il link, uno con il codice. Con l'app installata su iOS il link si apre in Safari, che ha salvataggi separati.
  2. Reti miste: almeno un telefono in rete mobile e gli altri in Wi-Fi. È la prova più importante: può servire il TURN.
  3. Host che blocca lo schermo per 10 secondi, poi per 2 minuti: la stanza riprende con lo stesso codice.
  4. Suggeritore che cambia app a metà turno: pausa, poi "Riprendi" con lo stesso bigliettino e lo stesso tempo.
  5. Partita intera con le tre manche, con l'host prima su iPhone e poi su Android.
  - Se qualcosa non va, annotare telefono, browser, rete e cosa si stava facendo.
- Superata la prova, aggiungere la voce nella home di burzi.eu (repository `burzino.github.io`), subito dopo Reverseur.
- Se i collegamenti falliscono spesso, valutare un TURN proprio.
- Giocare con un gruppo vero e segnare le carte troppo facili, difficili o ambigue.
