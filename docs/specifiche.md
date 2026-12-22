# Interdicteur - Specifiche

Gioco di gruppo con due modalità: **Classica** (§1-§3, un solo telefono: si fa indovinare una parola senza dire quelle vietate) e **Bigliettini** (§4-§7, un telefono a testa: ognuno scrive i propri bigliettini). Questo file è la fonte di verità per il comportamento; i test citano i CA. Il design (token, componenti) è quello di Imposteur: `../Imposteur/docs/design.md`.

## 1. Classica: regole

- Da 2 a 4 squadre con nome modificabile. I singoli giocatori non si inseriscono.
- A ogni turno un suggeritore della squadra tiene il telefono; un avversario guarda lo schermo con lui e controlla.
- Non si possono dire la parola, le 5 vietate, loro parti, derivati o traduzioni. Niente gesti né rumori. Decidono i giocatori: l'app non ascolta.
- Esiti: **Indovinata** +1, **Vietata** −1 (0 se la penalità è spenta), **Passa** 0 e in numero limitato.
- Alla fine del turno si rivedono le carte, si correggono gli esiti e si conferma.
- Un giro = un turno per ogni squadra. Finiti i giri vince chi ha più punti; in parità in testa si va allo spareggio.

| Opzione | Valori | Predefinito |
|---|---|---|
| Durata del turno | 30, 60, 90, 120 s | 60 s |
| Giri | 1-10 | 4 |
| Passa per turno | 0, 1, 3, 5, illimitati | 3 |
| Penalità per parola vietata | sì / no | sì |
| Categorie | una o più | tutte |

## 2. Classica: ambiguità risolte

- **D1. Spareggio separato dai punti.** I punti dello spareggio non si sommano al punteggio: decidono solo l'ordine tra chi era pari. Altrimenti uno spareggio andato male farebbe scendere le squadre in testa sotto la terza.
- **D2. Il punteggio può essere negativo.**
- **D3. Carta allo scadere.** Compare nel riepilogo come "Tempo scaduto", vale 0 e non si corregge. Conta come vista, quindi non torna subito.
- **D4. Limite di Passa e correzioni.** Il limite vale solo durante il turno: nel riepilogo si può segnare "Passata" anche oltre.
- **D5. Uscire non cancella.** Dopo la conferma si torna alla Home e la partita resta salvata ("Riprendi"). Si perde solo quando ne inizia un'altra.
- **D6. Conto alla rovescia interrotto.** Se la pagina va in secondo piano durante il 3-2-1 si torna a "Pronti". La carta si pesca solo alla fine del conto, quindi non è mai stata visibile.
- **D7. Ordine delle squadre** fisso, quello della configurazione, anche negli spareggi e nella rivincita.
- **D8. Nomi.** Un nome vuoto diventa "Squadra n". Due nomi uguali (senza distinguere maiuscole e accenti) bloccano l'avvio. Massimo 20 caratteri.
- **D9. Rimescolamento.** Quando le carte delle categorie scelte sono finite si rimettono tutte nel mazzo tranne quelle del turno in corso, per non rivederle subito.
- **D10. Pausa manuale.** Il pulsante di pausa si comporta come il secondo piano: nasconde la carta e ferma il tempo.
- **D11. Protezione dai tocchi accidentali.** Un esito è ignorato nei primi 500 ms della carta; "Conferma" nel primo secondo del riepilogo e "Inizia" nei primi 500 ms, perché occupano il posto dei pulsanti appena toccati.

## 3. Classica: criteri di accettazione

### Configurazione
- **CA-01** Si accettano da 2 a 4 squadre; nomi vuoti e doppi seguono D8.
- **CA-02** Valori predefiniti della tabella in §1; ogni opzione accetta solo i valori elencati.
- **CA-03** Senza categorie scelte non si inizia.
- **CA-04** L'ultima configurazione con cui si è iniziata una partita è riproposta alla successiva.

### Turno
- **CA-05** In "Pronti" non c'è nessuna carta. Dopo "Inizia" parte il conto 3-2-1, poi il turno con la durata scelta.
- **CA-06** Il tempo residuo è `istante di fine − adesso`, qualunque sia la frequenza degli aggiornamenti.
- **CA-07** Indovinata +1, Vietata −1 (0 senza penalità), Passa 0; ogni esito mostra una carta nuova.
- **CA-08** Finiti i Passa, il pulsante è disattivato e l'azione è ignorata; con "illimitati" non finiscono mai.
- **CA-09** Allo scadere il turno finisce e la carta in corso vale 0. Un tocco arrivato dopo l'istante di fine non conta.
- **CA-10** I doppi tocchi sono ignorati (D11).

### Pausa e ripresa
- **CA-11** In secondo piano il turno va in pausa, la carta sparisce e il tempo si ferma. Si riprende solo con un tocco, con la stessa carta e lo stesso residuo.
- **CA-12** Dopo un ricaricamento a metà turno la partita è in pausa, con il residuo salvato (precisione: 1 secondo).
- **CA-13** Un salvataggio corrotto, incompatibile o di un'altra versione delle carte si scarta senza errori.

### Riepilogo e punteggi
- **CA-14** Nel riepilogo si corregge l'esito di ogni carta giocata; i punti del turno si aggiornano. Il punteggio cambia solo con "Conferma".
- **CA-15** Tutte le squadre giocano lo stesso numero di turni.
- **CA-16** Con una sola squadra in testa, dopo l'ultimo giro la partita finisce.
- **CA-17** In parità in testa si gioca un giro di spareggio tra le sole squadre pari, ripetuto finché ne resta una.
- **CA-18** La classifica ordina per punti, poi per spareggi; chi resta pari condivide la posizione.
- **CA-19** "Rivincita" riparte da zero con stesse squadre e opzioni; "Nuova partita" apre la configurazione.

### Mazzo e carte
- **CA-20** Nessuna carta si ripete finché quelle delle categorie scelte non sono finite, anche tra partite diverse. Poi si rimescola (D9).
- **CA-21** `carte.json`: `versione`, id unici, parole senza doppioni, 5 vietate distinte e non vuote, nessuna uguale alla parola, categorie valide e bilanciate, almeno 300 carte in almeno 8 categorie. Il confronto ignora maiuscole e accenti.

### Telefono
- **CA-22** Suono e vibrazione a 5, 4, 3, 2, 1 secondi e allo scadere, disattivabili separatamente. Se una funzione manca, il gioco continua.
- **CA-23** Schermo acceso durante conto e turno, dove Wake Lock è supportato.
- **CA-24** Uscire da una partita in corso, anche con il tasto Indietro, chiede conferma. "Riprendi" compare solo con una partita non finita.
- **CA-25** Dopo la prima visita l'app si apre e la Classica si gioca offline, senza chiamate di rete.
- **CA-26** Tocchi da almeno 48 px; contrasto AA in tutti i temi; esiti riconoscibili anche da icona e testo; `prefers-reduced-motion` rispettato.

## 4. Bigliettini: regole

La versione digitale del gioco con i pezzetti di carta. Ognuno entra in una stanza dal proprio telefono, scrive nome e bigliettini; poi, a squadre, si fanno indovinare. Chi crea la stanza è l'**host** e gioca anche lui.

Fasi della stanza: **lobby** (squadre e opzioni) → **scrittura** → **partita** → **fine**.

| Opzione | Valori | Predefinito |
|---|---|---|
| Bigliettini a testa | 1-10 | 5 |
| Squadre | 2-4 | 2 |
| Durata del turno | 30, 45, 60, 90 s | 45 s |
| Manche | una o più tra Descrivi, Una parola, Mimo | tutte |
| Passa per turno | 0, 1, 3, illimitati | 1 |
| Penalità per errore | sì (−1) / no | no |
| Tema suggerito | testo libero, massimo 60 caratteri | vuoto |

- Almeno 2 giocatori per squadra, massimo 12 in tutto; le squadre possono essere diseguali.
- Un bigliettino è una parola o un'espressione di 1-40 caratteri. Non si possono dire la parola, sue parti, derivati o traduzioni.
- Ogni manche usa gli stessi bigliettini, rimescolati, in quest'ordine: **Descrivi** (si parla liberamente), **Una parola** (un solo indizio di una parola), **Mimo** (solo gesti).
- **Indovinato**: +1 e il bigliettino esce dalla manche. **Passa**: 0, torna nel sacchetto. **Errore**: 0 o −1, torna nel sacchetto e non consuma i Passa. Passati ed errati non si ripescano nello stesso turno, salvo che restino solo quelli.
- Allo scadere il bigliettino in mano torna nel sacchetto.
- A fine turno il suggeritore corregge gli esiti e conferma. Solo allora si aggiornano punti e sacchetto e si decide se la manche è finita.
- Finiti i bigliettini il turno termina; la manche dopo inizia con la squadra successiva. Le squadre si alternano e dentro ognuna il suggeritore ruota.
- A parità finale la vittoria è condivisa.

## 5. Bigliettini: ambiguità risolte

- **D12. Squadre** senza nome proprio: "Squadra 1"… Si entra senza squadra e la si sceglie. Inizia la Squadra 1; dentro la squadra si suggerisce in ordine d'ingresso.
- **D13. Ripresa dopo una caduta.** Quando il suggeritore torna, il turno resta in pausa finché tocca "Riprendi": altrimenti il tempo correrebbe mentre la pagina si carica. Stesso bigliettino, stesso residuo.
- **D14. Secondo piano.** Se il suggeritore o l'host lasciano l'app durante un turno, il turno va in pausa.
- **D15. Poteri dell'host in partita.** Può saltare il suggeritore prima del turno (tocca al compagno successivo) e terminare un turno in pausa o in riepilogo, con conferma. Vale anche se il suggeritore risulta collegato, così nessuno blocca la partita. Terminando, contano gli esiti già segnati; l'host non vede i testi.
- **D16. Bigliettino ripescato.** Lo stesso bigliettino può comparire più volte nel riepilogo di un turno, ma vale +1 una volta sola: segnandone uno "Indovinato", le altre sue righe "Indovinato" diventano "Passato".
- **D17. Bigliettino allo scadere.** Il suggeritore lo rivede nel riepilogo, vale 0 e non si corregge (come D3).
- **D18. Ingresso chiuso dalla scrittura.** I nuovi giocatori entrano solo in lobby. L'host può riportare tutti in lobby dalla scrittura o a fine partita: le consegne si annullano, ma ognuno ritrova i testi sul proprio telefono.
- **D19. Uscire.** In lobby e in scrittura libera il posto. In partita il posto resta riservato e si rientra dalla Home. Se esce l'host la stanza si chiude per tutti. Mentre l'host manca si può tornare alla Home tenendo il posto, oppure abbandonarlo.
- **D20. Consegna** possibile solo con tutti i bigliettini compilati. Si può partire senza quelli di chi non ha consegnato, purché ce ne sia almeno uno.
- **D21. Suoni e vibrazione** solo sul telefono del suggeritore: dodici telefoni insieme sarebbero un frastuono.
- **D22. Limite dichiarato.** Lo stato completo, testi compresi, sta nella memoria del telefono dell'host: l'interfaccia non lo mostra, ma chi sa usare gli strumenti del browser potrebbe leggerlo. È un gioco tra amici.
- **D23. Una scheda per giocatore.** Se lo stesso token si collega da un'altra scheda, la prima si ferma.

## 6. Bigliettini: protocollo

- **PeerJS** con il broker pubblico gratuito, dipendenza esterna: se è giù non si creano né si raggiungono stanze. L'host registra `interdicteur-<CODICE>`: 6 caratteri, senza 0, O, 1, I, L. Link d'invito: `#/bigliettini/<CODICE>`.
- I telefoni si collegano direttamente (WebRTC). Dove la rete lo impedisce serve un TURN: si usano quelli pubblici già previsti da PeerJS, senza garanzie. Se non bastano, il giocatore vede "collegamento fallito".
- Topologia a stella: i guest parlano solo con l'host, unica fonte di verità, che manda a ciascuno la sua vista completa a ogni cambiamento. Le azioni dell'host passano dalle stesse regole con una connessione logica interna; i suoi comandi (opzioni, sposta, mescola, rimuovi, avvia, salta, termina, rivincita, lobby) **non sono messaggi** e dalla rete non si possono inviare.
- I tipi stanno in `web/src/rete/contratto.ts`.

| Guest → host | |
|---|---|
| `unisciti { protocollo, nome, token? }` | ingresso o rientro |
| `scegli { squadra }` | lobby |
| `consegna { testi }`, `ritira` | scrittura |
| `inizia`, `pausa`, `riprendi`, `conferma { turno }` | suggeritore |
| `segna { turno, bigliettino, mossa, esito }` | suggeritore; `mossa` distingue lo stesso bigliettino ripescato |
| `correggi { turno, indice, esito }` | suggeritore, nel riepilogo |
| `esci`, `battito` | sempre |

| Host → guest | |
|---|---|
| `benvenuto { token }` | dopo un ingresso o rientro riuscito |
| `stato { vista }` | a ogni cambiamento |
| `battito { turno, residuoMs }` | ogni secondo: tempo residuo e prova di vita |
| `consegnaRifiutata { errori: [{ indice, motivo }] }` | solo a chi ha consegnato |
| `errore { motivo }` | ingresso rifiutato |
| `chiusa { motivo }` | stanza chiusa, giocatore rimosso, altra scheda |

- Un messaggio malformato, fuori fase o di chi non ne ha diritto si ignora senza rispondere.
- Chi tace per 8 secondi è considerato caduto, da entrambe le parti.
- `protocollo` cambia quando il contratto non è più compatibile: versioni diverse dell'app ricevono "aggiornate l'app".
- Salvataggi: `interdicteur.stanza` (host: stato completo), `interdicteur.ospite` (guest: codice e token), `interdicteur.bozza` (testi non consegnati). Si cancellano alla chiusura della stanza. `interdicteur.nome` resta.

## 7. Bigliettini: criteri di accettazione

### Stanza
- **CA-27** Opzioni della tabella in §4, modificabili dall'host solo in lobby; almeno una manche.
- **CA-28** Nomi unici (ignorando maiuscole, accenti e spazi), da 1 a 20 caratteri; massimo 12 giocatori. Ognuno sceglie la squadra; l'host sposta, mescola e rimuove. La scrittura inizia solo se tutti hanno una squadra e ogni squadra ha almeno 2 giocatori.
- **CA-29** L'host rivalida i bigliettini: né vuoti né oltre 40 caratteri. Per un doppione nella stanza, chi consegna per secondo riceve solo "Già presente, scrivine un altro".
- **CA-30** Tutti vedono chi ha consegnato. Si può ritirare e modificare finché l'host non avvia. Se manca qualcuno serve una conferma.

### Partita
- **CA-31** Le squadre si alternano e il suggeritore ruota nella sua squadra, anche con squadre diseguali.
- **CA-32** Ogni manche usa tutti i bigliettini. Finiti, il turno termina e la manche dopo parte dalla squadra successiva.
- **CA-33** Indovinato, Passa ed Errore seguono §4, compresi limite dei Passa e ripescaggio.
- **CA-34** Allo scadere il bigliettino in mano torna nel sacchetto. Un'azione arrivata dopo non conta.
- **CA-35** Il suggeritore corregge gli esiti; punti, sacchetto e fine della manche si decidono solo alla conferma, anche sull'ultimo bigliettino.
- **CA-36** La fine mostra classifica e punti per manche; a pari punti in testa la vittoria è condivisa.
- **CA-37** La rivincita tiene stanza, squadre e opzioni e riparte dalla scrittura con bigliettini nuovi.

### Rete
- **CA-38** Nessun messaggio contiene il testo di un bigliettino, tranne quelli al suo autore (in scrittura) e al suggeritore che lo ha in mano o lo rivede nel riepilogo. Vale anche per la vista dell'host.
- **CA-39** I messaggi non validi si scartano senza errori. I testi dei giocatori si mostrano sempre come testo.
- **CA-40** Doppi tocchi e messaggi duplicati o in ritardo non contano due volte.
- **CA-41** Il tempo lo decide l'host, che manda il residuo e mai un orario.
- **CA-42** Se cade il suggeritore il turno va in pausa e riprende al suo ritorno (D13). L'host può terminarlo.
- **CA-43** Se cade un altro giocatore la partita continua; rientra con il token. L'host può saltarlo quando tocca a lui.
- **CA-44** Se cade l'host gli altri vedono "In attesa dell'host" e riprovano da soli. Riaprendo l'app l'host riprende la stanza con lo stesso codice, anche se risulta ancora occupato; il turno è in pausa.
- **CA-45** Dalla scrittura in poi entra solo chi ha un token valido. Messaggi distinti per codice inesistente, stanza piena, partita iniziata, nome già usato, broker non raggiungibile, collegamento fallito, browser senza WebRTC. Dopo un ingresso fallito codice e nome restano scritti.
- **CA-46** I dati della stanza usano chiavi proprie, si cancellano alla chiusura e, se corrotti, si scartano. I salvataggi della Classica restano validi.
- **CA-47** PeerJS si carica solo entrando in Bigliettini. La Classica non fa chiamate di rete.
- **CA-48** L'host è avvisato di tenere l'app aperta. Schermo acceso per tutti mentre si è nella stanza, dove supportato.

## 8. Fuori perimetro

App Android, carte create dagli utenti nella Classica, riconoscimento vocale, statistiche storiche. In Bigliettini: chat, account, server proprio, giocatori senza telefono, spettatori, archivio dei bigliettini, parole vietate.
