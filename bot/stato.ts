import fs from "node:fs";
import path from "node:path";
import type { PostSpec, StoriaSpec } from "../remotion/tipi";

export const RADICE = path.resolve(import.meta.dirname, "..");
export const CODA = path.join(RADICE, "coda");
const FILE_STATO = path.join(CODA, "stato.json");
const REGISTRO = path.join(RADICE, "REGISTRO.md");

export type StatoVoce =
  | "in_attesa" // email mandata, aspetta la tua risposta
  | "approvato" // hai risposto SI: esce all'ora prevista
  | "scartato" // hai risposto NO
  | "pubblicato"
  | "scaduto" // ora passata senza approvazione (o troppo in ritardo)
  | "errore";

export type Voce = {
  id: string; // es. S20261212-k3f9
  tipo: "post" | "storia" | "reel";
  quando: string; // ISO UTC dell'uscita
  etichetta: string; // "sab 12/12 ore 12:00"
  stato: StatoVoce;
  tema: string;
  layout: string;
  spec: PostSpec | StoriaSpec;
  didascalia: string; // solo post (le storie via API non hanno didascalia)
  file: string; // percorso relativo alla radice, es. coda/S20261212-k3f9/storia.mp4
  versione: number; // 1 + numero di rifacimenti
  richieste: string[]; // le tue richieste di modifica
  creato: string;
  aggiornato: string;
  igMediaId?: string;
  permalink?: string;
  errore?: string;
  copertina?: string; // solo reel
  cartellaReel?: string; // solo reel
  formato?: string; // solo storie: consiglio, ritrovi, app, reel, chat, sondaggio, primadopo
};

export type Stato = {
  voci: Voce[];
  risposteLette: string[]; // Message-ID delle email già lette
  contatori: { post: number; storia: number; reel?: number };
};

export function leggiStato(): Stato {
  if (!fs.existsSync(FILE_STATO)) return { voci: [], risposteLette: [], contatori: { post: 0, storia: 0 } };
  return JSON.parse(fs.readFileSync(FILE_STATO, "utf8"));
}

export function salvaStato(s: Stato) {
  fs.mkdirSync(CODA, { recursive: true });
  s.risposteLette = s.risposteLette.slice(-300);
  fs.writeFileSync(FILE_STATO, JSON.stringify(s, null, 2) + "\n");
}

// Registro leggibile di tutto quello che è successo.
export function registra(riga: string) {
  const ora = new Date().toLocaleString("it-IT", { timeZone: "Europe/Rome" });
  if (!fs.existsSync(REGISTRO)) {
    fs.writeFileSync(REGISTRO, "# Registro del bot Instagram FitClick\n\n| Quando (ora italiana) | Evento |\n|---|---|\n");
  }
  fs.appendFileSync(REGISTRO, `| ${ora} | ${riga.replace(/\|/g, "/").replace(/\n/g, " ")} |\n`);
  console.log(`[registro] ${riga}`);
}

export const codiceCasuale = () => Math.random().toString(36).slice(2, 6).padEnd(4, "x");
