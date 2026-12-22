# Interdicteur - Stato

Aggiornato il 2026-12-22.

## Fatto
- **Classica** completa: logica, 360 carte in 8 categorie, interfaccia, PWA, icone.
- **Bigliettini** completa: logica, rete, interfaccia.
- Prove in Chromium sulla build, a 360×640 e 390×844, chiaro e scuro, con controllo axe (WCAG A e AA):
  - Classica (anche ad alto contrasto): partita intera con pausa, ricaricamento, correzione e doppio spareggio; riapertura offline; nessuna richiesta di rete esterna.
  - Bigliettini, broker locale, 4 contesti separati: tre manche, ricaricamento del suggeritore e dell'host, correzioni, rivincita, chiusura; errori d'ingresso, rimozione, salto, uscita e rientro; broker perso e ritrovato; app in secondo piano (simulato).
  - Bigliettini, broker pubblico, stesso computer: ingresso di 4 giocatori e inizio del turno.
- **Online** su https://burzi.eu/interdicteur/ dal 2026-12-22, con deploy automatico a ogni push su `main` e voce nella home di burzi.eu. Verificati online: manifest, icone, service worker, riapertura offline, avvio di una partita Classica, ingresso in una stanza con il link d'invito.

## Da fare
- Provare su telefoni reali:
  - **iOS (Safari e app installata)**: audio dopo il primo tocco, dopo una chiamata e con l'interruttore silenzioso; schermo acceso; assenza di vibrazione; gesto Indietro dal bordo; aree sicure.
  - **Android (Chrome e app installata)**: vibrazione, schermo acceso, tasto Indietro, blocco schermo a metà turno, icona adattiva.
  - Su entrambi: installazione, apertura in modalità aereo, leggibilità in due sullo stesso schermo.
- Provare Bigliettini su telefoni reali (finora solo contesti di browser sullo stesso computer):
  - iOS e Android nella stessa stanza; Wi-Fi e rete mobile insieme, che è il caso in cui può servire il TURN.
  - L'host che blocca lo schermo, riceve una chiamata o cambia app, per pochi secondi e per minuti; poi rientro di tutti.
  - Lettura del QR con la fotocamera, condivisione del link, link aperto con l'app installata (su iOS si apre in Safari, con salvataggi separati).
  - Una stanza da 12.
- Se i collegamenti falliscono spesso, valutare un TURN proprio.
- Giocare con un gruppo vero e segnare le carte troppo facili, difficili o ambigue.
