// Contenuto di un post o di una storia, scritto da Claude e disegnato dai template.

export type Voce = { titolo: string; descrizione: string };

export type RigaConfronto = { voce: string; prima: string; conFitclick: string };

export const SFONDI = ["alone-destra", "alone-basso", "griglia", "diagonale", "cornice"] as const;
export type Sfondo = (typeof SFONDI)[number];

export const ANIMAZIONI = ["sale", "tendina", "parola", "zoom"] as const;
export type Animazione = (typeof ANIMAZIONI)[number];

export const LAYOUT_POST = ["numbered", "compare", "hero", "domanda", "manifesto", "checklist"] as const;
export const LAYOUT_STORIA = ["centered", "list", "minimal", "parola", "domanda", "primadopo", "app", "chat", "sondaggio", "reel"] as const;

// Messaggio della chat (layout "chat"): "cliente" a sinistra in grigio, "pt" a destra in verde.
export type Messaggio = { da: "cliente" | "pt"; testo: string };

export type PostSpec = {
  layout: (typeof LAYOUT_POST)[number];
  sfondo: Sfondo;
  kicker: string;
  titolo: string[]; // max 3 righe
  paroleVerdi: string[]; // parole del titolo da colorare in verde
  parolaChiave: string; // manifesto: parola bianca su blocco verde
  sottotitolo: string; // domanda: è la risposta
  voci: Voce[]; // numbered / hero / checklist: 3 voci
  confronto: { colonnaPrima: string; righe: RigaConfronto[] } | null; // solo compare
  cta: string;
};

export type StoriaSpec = {
  layout: (typeof LAYOUT_STORIA)[number];
  sfondo: Sfondo;
  animazione: Animazione;
  kicker: string;
  titolo: string[];
  paroleVerdi: string[];
  parolaChiave: string; // parola: parola bianca su blocco verde
  testo: string[]; // centered / minimal / parola / domanda (= la risposta)
  righe: Voce[]; // solo list: 3 righe
  confronto: { colonnaPrima: string; righe: RigaConfronto[] } | null; // solo primadopo
  nota: string; // frase verde finale
  cta: string;
  schermata?: { file: string; da: number; a: number }; // app: immagine in public/, scorrimento (0-1) dall'alto
  ora?: string; // chat: ora dei messaggi, es. "23:14"
  messaggi?: Messaggio[]; // chat
  opzioni?: string[]; // sondaggio: 3 risposte
  video?: string; // reel: indirizzo del video del reel da mostrare
};

export const COLORI = {
  fondo: "#030506",
  verdeSuperfici: "#0F8C08",
  verdeTesto: "#4EC814",
  bianco: "#FFFFFF",
  descrizioni: "#C6CFC9",
  secondari: "#8E9A93",
  card: "#0A100D",
};
