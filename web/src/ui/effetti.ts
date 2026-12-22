// Suoni (Web Audio, senza file) e vibrazione (CA-22). Se il browser non li ha, il gioco continua in silenzio.

export interface Effetti {
  /** Da chiamare dentro un tocco: iOS avvia l'audio solo cosi'. */
  sblocca(): void;
  avviso(suoni: boolean, vibrazione: boolean): void;
  scaduto(suoni: boolean, vibrazione: boolean): void;
}

let contesto: AudioContext | null = null;

function sblocca(): void {
  try {
    contesto ??= new AudioContext();
    // "interrupted" (iOS, dopo una chiamata) non e' nei tipi: si riprende da ogni stato diverso da "running"
    if (contesto.state !== "running") void contesto.resume().catch(() => undefined);
    const vuoto = contesto.createBufferSource();
    vuoto.buffer = contesto.createBuffer(1, 1, contesto.sampleRate);
    vuoto.connect(contesto.destination);
    vuoto.start();
  } catch {
    // Web Audio assente
  }
}

function nota(frequenza: number, dopo: number, durata: number, tipo: OscillatorType): void {
  try {
    if (contesto?.state !== "running") return;
    const inizio = contesto.currentTime + dopo;
    const oscillatore = contesto.createOscillator();
    const volume = contesto.createGain();
    oscillatore.type = tipo;
    oscillatore.frequency.value = frequenza;
    volume.gain.setValueAtTime(0.0001, inizio);
    volume.gain.exponentialRampToValueAtTime(0.4, inizio + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.0001, inizio + durata);
    oscillatore.connect(volume).connect(contesto.destination);
    oscillatore.start(inizio);
    oscillatore.stop(inizio + durata + 0.02);
  } catch {
    // ignorato
  }
}

function vibra(schema: number | number[]): void {
  try {
    navigator.vibrate?.(schema);
  } catch {
    // iOS: assente
  }
}

export const effettiDelBrowser: Effetti = {
  sblocca,
  avviso(suoni, vibrazione) {
    if (suoni) nota(880, 0, 0.12, "sine");
    if (vibrazione) vibra(60);
  },
  scaduto(suoni, vibrazione) {
    if (suoni) {
      nota(330, 0, 0.3, "square");
      nota(220, 0.3, 0.6, "square");
    }
    if (vibrazione) vibra([200, 100, 400]);
  },
};
