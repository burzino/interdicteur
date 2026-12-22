import type { Esito } from "../gioco/modelli";

/** Testi dell'interfaccia. */
export const t = {
  titolo: "Interdicteur",
  indietro: "Indietro",
  esci: "Esci dalla partita",
  tornaHome: "Torna alla Home",
  annulla: "Annulla",

  homeSottotitolo: "Fai indovinare le parole alla tua squadra",
  classica: "Classica",
  classicaDescrizione: "Un solo telefono, anche offline",
  bigliettini: "Bigliettini",
  bigliettiniDescrizione: "Ognuno dal proprio telefono",
  rientra: (codice: string) => `Rientra nella stanza ${codice}`,
  modalita: "Modalità",
  caricamento: "Caricamento…",
  caricamentoFallito: "Non riesco a caricare Bigliettini. Controlla la connessione e riprova.",
  riprova: "Riprova",
  riprendiPartita: "Riprendi la Classica",
  nuovaPartita: "Nuova partita",
  comeSiGioca: "Come si gioca",
  impostazioni: "Impostazioni",
  nuovaTitolo: "C'è già una partita in corso",
  nuovaMessaggio: "Se ne inizi una nuova, quella in corso va persa.",

  configTitolo: "Nuova partita",
  squadre: "Squadre",
  nomeSquadra: (n: number) => `Nome della squadra ${n}`,
  rimuoviSquadra: (n: number) => `Rimuovi la squadra ${n}`,
  aggiungiSquadra: "+ Aggiungi squadra",
  massimoSquadre: "Massimo 4 squadre",
  nomeDoppio: "Nome già usato",
  durata: "Durata del turno",
  secondi: (n: number) => `${n} s`,
  giri: "Giri",
  configDiminuisci: "Diminuisci",
  configAumenta: "Aumenta",
  passaPerTurno: "Passa per turno",
  illimitati: "Illimitati",
  penalita: "Penalità",
  penalitaDescrizione: "Una parola vietata toglie un punto",
  categorie: "Categorie",
  tutte: "Tutte",
  nessuna: "Nessuna",
  carteRimaste: (rimaste: number, totali: number) =>
    totali === 1 ? `${rimaste} carta nuova su 1` : `${rimaste} carte nuove su ${totali}`,
  nessunaCategoria: "Scegli almeno una categoria",
  iniziaPartita: "Inizia partita",

  giro: (n: number, tot: number) => `Giro ${n} di ${tot}`,
  spareggio: (n: number) => (n === 1 ? "Spareggio" : `Spareggio ${n}`),
  tocca: "Tocca a",
  prontiAiuto: "Il telefono va al suggeritore. Un avversario guarda lo schermo e controlla.",
  spareggioAiuto: "Parità in testa: giocano solo le squadre a pari punti.",
  punteggi: "Punteggi",
  allaPari: "Spareggio",
  inizia: "Inizia",
  preparati: "Preparati",

  nonDire: "Non dire",
  pausa: "Pausa",
  tempoRimasto: "Tempo rimasto",
  passaRimasti: (n: number) => (n === Infinity ? "Passa" : `Passa (${n})`),
  inPausa: "In pausa",
  inPausaAiuto: "La carta è nascosta e il tempo è fermo.",
  riprendi: "Riprendi",

  riepilogo: "Riepilogo",
  riepilogoAiuto: "Un esito è sbagliato? Correggilo prima di confermare.",
  nessunaCarta: "Nessuna carta giocata in questo turno.",
  tempoScaduto: "Tempo scaduto",
  puntiDelTurno: "Punti del turno",
  conferma: "Conferma",
  esitoDi: (parola: string) => `Esito di ${parola}`,

  fine: "Fine partita",
  vince: "Vince",
  classifica: "Classifica",
  rivincita: "Rivincita",
  alloSpareggio: (punti: readonly number[]) => `Allo spareggio: ${punti.map(conSegno).join(", poi ")}`,

  esciTitolo: "Uscire dalla partita?",
  esciMessaggio: "La partita resta salvata: potrai riprenderla dalla Home.",
  esciConferma: "Esci",
  esciResta: "Resta",

  tema: "Tema",
  temi: { SISTEMA: "Sistema", CHIARO: "Chiaro", SCURO: "Scuro", ALTO_CONTRASTO: "Alto contrasto" },
  avvisi: "Avvisi di fine turno",
  suoni: "Suoni",
  suoniDescrizione: "Negli ultimi 5 secondi e allo scadere",
  vibrazione: "Vibrazione",
  vibrazioneDescrizione: "Non disponibile su tutti i telefoni",
} as const;

export const ESITO: Record<Esito, string> = {
  indovinata: "Indovinata",
  vietata: "Vietata",
  passata: "Passata",
};

/** +2, 0, −1 (con il segno meno tipografico). */
export function conSegno(n: number): string {
  return n > 0 ? `+${n}` : numero(n);
}
export function numero(n: number): string {
  return n < 0 ? `−${-n}` : `${n}`;
}

export const REGOLE: readonly (readonly [string, string])[] = [
  ["In breve", "Fai indovinare la parola alla tua squadra senza dire quella parola né le 5 vietate. Basta un telefono, anche offline."],
  [
    "Il turno",
    "Un suggeritore della squadra prende il telefono. Un avversario guarda lo schermo con lui e controlla. Gli altri della squadra provano a indovinare finché c'è tempo.",
  ],
  [
    "Cosa non si può dire",
    "La parola, le vietate, le loro parti, i derivati e le traduzioni. Niente gesti e niente rumori. In caso di dubbio decidete voi: l'app non ascolta.",
  ],
  [
    "I tre pulsanti",
    "Indovinata: +1. Vietata: −1, o 0 se avete tolto la penalità. Passa: 0, ma i Passa di ogni turno sono limitati. La carta rimasta a tempo scaduto non vale nulla.",
  ],
  ["Il riepilogo", "A fine turno rivedete le carte. Se un esito è sbagliato lo correggete, poi confermate il punteggio."],
  [
    "Chi vince",
    "Dopo l'ultimo giro vince chi ha più punti. Se siete pari in testa, giocate uno spareggio tra le sole squadre pari, finché ne resta una. I punti dello spareggio decidono solo quello.",
  ],
  ["La pausa", "Se lasciate l'app durante un turno, il tempo si ferma e la carta sparisce. Si riprende con un tocco."],
];

export const REGOLE_BIGLIETTINI: readonly (readonly [string, string])[] = [
  [
    "In breve",
    "Ognuno scrive i suoi bigliettini e li mette nel sacchetto. Poi, a squadre, si fanno indovinare in tre manche sempre più difficili, sempre con gli stessi bigliettini.",
  ],
  [
    "La stanza",
    "Uno crea la stanza e gli altri entrano dal proprio telefono con codice, link o QR. Serve internet. Si gioca da 4 a 12, almeno 2 per squadra.",
  ],
  [
    "Le manche",
    "Descrivi: si parla liberamente. Una parola: un solo indizio di una parola. Mimo: solo gesti. Una manche finisce quando tutti i bigliettini sono stati indovinati.",
  ],
  ["Cosa non si può dire", "Ciò che c'è scritto, le sue parti, i derivati e le traduzioni."],
  [
    "Il turno",
    "Il bigliettino appare solo sul telefono di chi suggerisce. Indovinato: +1. Passa: torna nel sacchetto, ma i Passa sono limitati. Errore: torna nel sacchetto, con −1 se avete attivato la penalità.",
  ],
  ["Il riepilogo", "A fine turno chi ha suggerito può correggere gli esiti, poi conferma."],
  ["Chi vince", "La squadra con più punti nella somma delle manche. A pari punti si vince insieme."],
  [
    "Se cade la linea",
    "Il gioco aspetta: chi ha perso il collegamento rientra al suo posto. Chi ha creato la stanza deve tenere l'app aperta, perché la partita vive sul suo telefono.",
  ],
];
