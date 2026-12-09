// Contenuto di un post o di una storia, scritto da Claude e disegnato dai template.

export type Voce = { titolo: string; descrizione: string };

export type RigaConfronto = { voce: string; prima: string; conFitclick: string };

export const SFONDI = ["alone-destra", "alone-basso", "griglia", "diagonale", "cornice"] as const;
export type Sfondo = (typeof SFONDI)[number];

export const ANIMAZIONI = ["sale", "tendina", "parola", "zoom"] as const;
export type Animazione = (typeof ANIMAZIONI)[number];

export const LAYOUT_POST = ["numbered", "compare", "hero", "domanda", "manifesto", "checklist"] as const;
export const LAYOUT_STORIA = ["centered", "list", "minimal", "parola", "domanda", "primadopo"] as const;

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
