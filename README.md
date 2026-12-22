# Interdicteur

Gioco di gruppo in italiano per 2-4 squadre, senza account. È una PWA con due modalità:

- **Classica**, un solo telefono: fai indovinare una parola senza dire quelle vietate. Dopo la prima visita funziona offline.
- **Bigliettini**, un telefono a testa (4-12 giocatori): ognuno scrive i suoi bigliettini, poi si fanno indovinare in tre manche. Serve internet: i telefoni si collegano tra loro con PeerJS e la partita vive su quello di chi crea la stanza, che deve tenere l'app aperta.

Bigliettini non ha un server proprio: usa il broker pubblico di PeerJS e i suoi server STUN e TURN gratuiti, senza garanzie. Se il TURN non risponde, alcune reti (rete mobile, Wi-Fi aziendali o di locali) possono impedire il collegamento: di solito basta mettersi sullo stesso Wi-Fi.

**Si gioca su https://burzi.eu/interdicteur/**

## Avvio

Serve Node 24.

```bash
cd web
npm install
npm run dev      # http://localhost:5173/interdicteur/
npm test
npm run build    # controllo dei tipi + build in web/dist/
npm run preview  # prova la build, service worker compreso
```

Per provare Bigliettini senza il broker pubblico, avviane uno locale (`npx peer --port 9000`) e lancia `dev` o `build` con `VITE_BROKER=localhost:9000`. Bastano più finestre con profili separati: due schede dello stesso profilo sono lo stesso giocatore.

## Pubblicazione

Ogni push su `main` avvia `.github/workflows/pages.yml`: test, controllo dei tipi, build e deploy su GitHub Pages. Se un passo fallisce non si pubblica nulla. Il dominio arriva dal repository `burzino.github.io`: qui non serve un `CNAME`.

## Documenti

- `docs/specifiche.md`: regole e criteri di accettazione.
- `CLAUDE.md`: architettura e convenzioni per chi modifica il codice.
- `STATO.md`: cosa è fatto e cosa manca.
