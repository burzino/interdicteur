import type { EsitoTurno, Manche, Opzioni } from "../bigliettini/modelli";
import type { MotivoTesto } from "../bigliettini/scrittura";
import type { Esito } from "../gioco/modelli";
import type { Blocco } from "../rete/stanza";
import type { Avviso } from "./stanza.svelte";

const quanti = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`;

/** Testi di Bigliettini. */
export const tb = {
  cosaFare: "Cosa vuoi fare?",
  unisciti: "Unisciti",
  creaStanza: "Crea stanza",
  nome: "Il tuo nome",
  codice: "Codice della stanza",
  codiceAiuto: "6 caratteri, li vede chi è già nella stanza",
  entra: "Entra",
  stanzaSalvataTitolo: "Hai già una stanza aperta",
  stanzaSalvataMessaggio: (codice: string) => `Se ne crei una nuova, la stanza ${codice} va persa.`,
  serveRete: "Serve internet. Ognuno gioca dal proprio telefono.",

  aTesta: "Bigliettini a testa",
  numeroSquadre: "Squadre",
  manche: "Manche",
  penalitaDescrizione: "Un errore toglie un punto",
  tema: "Tema suggerito (facoltativo)",
  temaEsempio: "Es. personaggi famosi",
  temaDi: (tema: string) => `Tema: ${tema}`,

  collegamento: "Collegamento",
  collegamentoInCorso: "Mi collego…",
  attesaHost: "In attesa dell'host",
  attesaHostAiuto: "Chi ha creato la stanza non è collegato. Riprovo da solo: appena torna, si riparte da qui.",
  riapertura: "Riapro la stanza",
  riaperturaAiuto:
    "Può volerci fino a un minuto se il codice risulta ancora occupato. Se l'app è aperta anche in un'altra scheda, chiudila.",
  tornaDopo: "Torna alla Home",
  abbandona: "Abbandona la stanza",
  chiudiStanza: "Chiudi la stanza",

  esci: "Esci dalla stanza",
  esciHostTitolo: "Chiudere la stanza?",
  esciHostMessaggio: "La partita vive su questo telefono: se esci finisce per tutti.",
  esciTitolo: "Uscire dalla stanza?",
  esciPartita: "Il tuo posto resta riservato: potrai rientrare dalla Home.",
  esciLobby: "Lasci libero il tuo posto.",
  abbandonaMessaggio: "Non potrai più riprendere il tuo posto in questa partita.",

  stanza: (codice: string) => `Stanza ${codice}`,
  condividi: "Condividi il link",
  copia: "Copia il link",
  copiato: "Link copiato",
  copiaFallita: "Copia non riuscita: dettate il codice",
  qr: "Codice QR per entrare nella stanza",
  invito: "Unisciti alla partita di Bigliettini su Interdicteur",
  tieniAperto: "Tieni l'app aperta e lo schermo acceso: la partita vive su questo telefono.",
  opzioni: "Opzioni",
  senzaSquadra: "Senza squadra",
  entraInSquadra: "Entra",
  entraIn: (squadra: string) => `Entra nella ${squadra}`,
  tu: "tu",
  host: "host",
  nonCollegato: "non collegato",
  squadraDi: (nome: string) => `Squadra di ${nome}`,
  rimuovi: (nome: string) => `Rimuovi ${nome}`,
  rimuoviTitolo: (nome: string) => `Rimuovere ${nome}?`,
  rimuoviMessaggio: "Verrà scollegato dalla stanza.",
  rimuoviSi: "Rimuovi",
  mescola: "Mescola squadre",
  iniziaScrittura: "Inizia a scrivere",
  attesaScrittura: "Si comincia quando l'host dà il via.",
  vuota: "Ancora nessuno",

  scrivi: "Scrivi i bigliettini",
  bigliettino: (n: number) => `Bigliettino ${n}`,
  consegna: "Consegna",
  modifica: "Modifica",
  consegnati: "Consegnati",
  consegnatiAiuto: "Puoi modificarli finché l'host non avvia la partita.",
  chiHaConsegnato: (n: number, tot: number) => `Hanno consegnato ${n} su ${tot}`,
  haConsegnato: "consegnato",
  staScrivendo: "sta scrivendo",
  avviaPartita: "Avvia la partita",
  avviaTitolo: "Avviare senza tutti i bigliettini?",
  avviaMessaggio: (nomi: string) => `Mancano quelli di: ${nomi}. Giocheranno comunque.`,
  avviaSi: "Avvia",
  tornaLobby: "Torna alle squadre",
  attesaAvvio: "La partita parte quando l'host dà il via.",

  mancheDi: (n: number, tot: number) => `Manche ${n} di ${tot}`,
  toccaATe: "Tocca a te!",
  toccaA: (nome: string) => `Tocca a ${nome}`,
  suggerisce: (nome: string) => `Suggerisce ${nome}`,
  attesaInizio: "Il turno inizia quando chi suggerisce è pronto.",
  iniziaAiuto: "Il bigliettino lo vedi solo tu. Tocca quando la tua squadra è pronta.",
  inPausaMio: "Il bigliettino è nascosto e il tempo è fermo.",
  inPausaAltri: "Il tempo è fermo. Riprende chi suggerisce.",
  controlla: (nome: string) => `${nome} controlla gli esiti`,
  rimasti: (n: number) => quanti(n, "bigliettino rimasto", "bigliettini rimasti"),
  assenti: (nomi: string) => `Non collegati: ${nomi}`,
  salta: (nome: string) => `Salta ${nome}`,
  saltaTitolo: (nome: string) => `Saltare ${nome}?`,
  saltaMessaggio: "Suggerirà la persona successiva della stessa squadra.",
  saltaSi: "Salta",
  termina: "Termina il turno",
  terminaTitolo: "Terminare il turno?",
  terminaMessaggio: "Valgono gli esiti già segnati. Poi tocca alla squadra successiva.",
  terminaSi: "Termina",
  nessuno: "Nessun bigliettino giocato in questo turno.",

  vincono: "Vincono insieme",
  perManche: "Punti per manche",
  totale: "Totale",
  squadra: "Squadra",
  attesaRivincita: "L'host può proporre la rivincita.",
} as const;

export const MANCHE_TESTI: Record<Manche, { nome: string; regola: string }> = {
  descrivi: { nome: "Descrivi", regola: "Si parla liberamente, senza dire ciò che c'è scritto, sue parti, derivati o traduzioni." },
  "una-parola": { nome: "Una parola", regola: "Un solo indizio, di una sola parola." },
  mimo: { nome: "Mimo", regola: "Solo gesti: niente parole né suoni." },
};

export const ERRORE_TESTO: Record<MotivoTesto, string> = {
  vuoto: "Scrivi qualcosa",
  lungo: "Massimo 40 caratteri",
  presente: "Già presente, scrivine un altro",
};

export const BLOCCO: Record<Blocco, string> = {
  "senza-squadra": "Qualcuno non ha ancora una squadra",
  "squadra-piccola": "Servono almeno 2 giocatori per squadra",
  "nessun-bigliettino": "Non c'è ancora nessun bigliettino",
};

export const AVVISO: Record<Avviso, string> = {
  "codice-inesistente": "Nessuna stanza con questo codice. Controllalo, e verifica che l'host abbia l'app aperta.",
  "codice-occupato": "Non sono riuscito a creare la stanza. Riprova.",
  broker: "Il servizio che mette in contatto i telefoni non risponde. Controlla la connessione e riprova.",
  collegamento:
    "La stanza esiste, ma i due telefoni non riescono a collegarsi. Provate a mettervi sullo stesso Wi-Fi o a cambiare rete.",
  "non-supportato":
    "Questo browser non sa collegare i telefoni tra loro. Aggiornalo o usane un altro. La Classica funziona lo stesso.",
  piena: "La stanza è piena: massimo 12 giocatori.",
  iniziata: "La partita è già iniziata: può rientrare solo chi c'era.",
  "nome-doppio": "C'è già qualcuno con questo nome. Scegline un altro.",
  "non-in-stanza": "Il tuo posto in questa stanza non c'è più.",
  versione: "Avete versioni diverse dell'app. Ricaricate la pagina su entrambi i telefoni.",
  chiusa: "L'host ha chiuso la stanza.",
  rimosso: "L'host ti ha rimosso dalla stanza.",
  altrove: "La partita è stata aperta in un'altra scheda, e continua lì.",
};

/** Le parti condivise con la Classica usano i suoi esiti (icona e colore). */
export const COME_CLASSICA: Record<EsitoTurno, Esito> = {
  indovinato: "indovinata",
  errore: "vietata",
  passato: "passata",
};
export const DA_CLASSICA: Record<Esito, EsitoTurno> = {
  indovinata: "indovinato",
  vietata: "errore",
  passata: "passato",
};
export const ESITO_BIGLIETTINO: Record<Esito, string> = {
  indovinata: "Indovinato",
  vietata: "Errore",
  passata: "Passato",
};

export function riassunto(o: Opzioni): string {
  return [
    `${o.aTesta} a testa`,
    `turni da ${o.durata} s`,
    o.manche.map((m) => MANCHE_TESTI[m].nome).join(", "),
    o.passa === null ? "Passa illimitati" : `${o.passa} Passa`,
    o.penalita ? "errore −1" : "nessuna penalità",
  ].join(" · ");
}
