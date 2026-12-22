// Trasporto vero, su PeerJS. Importato solo dal pezzo dell'app dedicato a Bigliettini (CA-47).
import { Peer, util, type DataConnection, type PeerOptions } from "peerjs";
import { ErroreRete, type GuastoRete, type Rete } from "./trasporto";

const PREFISSO = "interdicteur-";
const LIMITE_MS = 15_000;
const RIPROVA_BROKER_MS = 3_000;
/** Tempo lasciato agli ultimi messaggi prima di chiudere. */
const ADDIO_MS = 400;

/** Broker alternativo per le prove, es. VITE_BROKER=localhost:9000. In produzione: quello pubblico di PeerJS. */
function opzioni(): PeerOptions {
  const broker: string | undefined = import.meta.env.VITE_BROKER;
  if (!broker) return {};
  const [host, porta] = broker.split(":");
  return { host, port: Number(porta), path: "/", secure: false };
}

function guasto(e: { type: string }): GuastoRete {
  if (e.type === "unavailable-id") return "codice-occupato";
  if (e.type === "peer-unavailable") return "codice-inesistente";
  if (e.type === "browser-incompatible") return "non-supportato";
  if (e.type === "webrtc") return "collegamento";
  return "broker";
}

const congeda = (conn: DataConnection) => setTimeout(() => conn.close(), ADDIO_MS);

export const retePeer: Rete = {
  supportata: util.supports.data,

  apri(codice, ascolto) {
    return new Promise((risolvi, rifiuta) => {
      const peer = new Peer(PREFISSO + codice, opzioni());
      const connessioni = new Map<string, DataConnection>();
      let aperta = false;
      const fallisci = (g: GuastoRete) => {
        if (aperta) return;
        clearTimeout(limite);
        peer.destroy();
        rifiuta(new ErroreRete(g));
      };
      const limite = setTimeout(() => fallisci("broker"), LIMITE_MS);

      peer.on("error", (e) => fallisci(guasto(e)));
      // Broker perso a stanza aperta: chi e' collegato resta, ma senza broker nessuno rientra.
      peer.on("disconnected", () => {
        if (!aperta) return;
        setTimeout(() => {
          if (!peer.destroyed && peer.disconnected) peer.reconnect();
        }, RIPROVA_BROKER_MS);
      });
      peer.on("connection", (conn) => {
        const id = conn.connectionId;
        const cade = () => {
          if (connessioni.delete(id)) ascolto.caduta(id);
        };
        connessioni.set(id, conn);
        conn.on("data", (d) => {
          if (connessioni.has(id)) ascolto.messaggio(id, d);
        });
        conn.on("close", cade);
        conn.on("error", cade);
      });
      peer.on("open", () => {
        if (aperta) return; // riconnessione al broker
        aperta = true;
        clearTimeout(limite);
        risolvi({
          invia: (id, m) => {
            const conn = connessioni.get(id);
            if (conn?.open) void conn.send(m);
          },
          scollega: (id) => {
            const conn = connessioni.get(id);
            connessioni.delete(id);
            if (conn) congeda(conn);
          },
          chiudi: () => void setTimeout(() => peer.destroy(), ADDIO_MS),
        });
      });
    });
  },

  collega(codice, ascolto) {
    return new Promise((risolvi, rifiuta) => {
      const peer = new Peer(opzioni());
      let aperta = false;
      let chiusa = false;
      let brokerRaggiunto = false;
      const fallisci = (g: GuastoRete) => {
        if (aperta || chiusa) return;
        chiusa = true;
        clearTimeout(limite);
        peer.destroy();
        rifiuta(new ErroreRete(g));
      };
      const limite = setTimeout(() => fallisci(brokerRaggiunto ? "collegamento" : "broker"), LIMITE_MS);

      peer.on("error", (e) => fallisci(guasto(e)));
      peer.on("open", () => {
        if (brokerRaggiunto) return;
        brokerRaggiunto = true;
        const conn = peer.connect(PREFISSO + codice, { reliable: true, serialization: "json" });
        const cade = () => {
          if (!aperta) return fallisci("collegamento");
          if (chiusa) return;
          chiusa = true;
          peer.destroy();
          ascolto.caduta();
        };
        conn.on("data", (d) => {
          if (!chiusa) ascolto.messaggio(d);
        });
        conn.on("close", cade);
        conn.on("error", cade);
        conn.on("open", () => {
          if (chiusa) return;
          aperta = true;
          clearTimeout(limite);
          risolvi({
            invia: (m) => {
              if (conn.open) void conn.send(m);
            },
            chiudi: () => {
              chiusa = true;
              setTimeout(() => peer.destroy(), ADDIO_MS);
            },
          });
        });
      });
    });
  },
};
