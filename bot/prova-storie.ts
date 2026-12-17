// Prova di render dei formati di storia nuovi (nessuna email, nessuna pubblicazione): crea in out/ un MP4 per formato.
import { renderStoria } from "./render";
import type { StoriaSpec } from "../remotion/tipi";

const base = {
  sfondo: "alone-destra",
  animazione: "sale",
  parolaChiave: "",
  paroleVerdi: [] as string[],
  righe: [] as StoriaSpec["righe"],
  confronto: null,
  testo: [] as string[],
  nota: "",
  cta: "PROVA 14 GIORNI",
} as const;

const prove: Record<string, StoriaSpec> = {
  app: {
    ...base,
    layout: "app",
    kicker: "Dentro l'app",
    titolo: ["I CLIENTI SI", "ISCRIVONO DA SOLI"],
    paroleVerdi: ["DA SOLI"],
    testo: ["Mandi un link", "Compilano loro", "Li trovi qui"],
    nota: "Zero moduli a mano",
    schermata: { file: "app/app-clienti.png", da: 0.1, a: 0.26 },
  },
  chat: {
    ...base,
    layout: "chat",
    sfondo: "griglia",
    kicker: "Il cliente ti scrive",
    ora: "23:14",
    messaggi: [
      { da: "cliente", testo: "scusa l'orario" },
      { da: "cliente", testo: "quante lezioni mi rimangono?" },
    ],
    titolo: ["LO VEDE", "DA SOLO"],
    paroleVerdi: ["DA SOLO"],
    testo: ["Lezioni e crediti", "sono nel suo portale"],
    nota: "E tu stasera riposi",
  },
  sondaggio: {
    ...base,
    layout: "sondaggio",
    sfondo: "diagonale",
    kicker: "Tu come fai?",
    titolo: ["COME TIENI IL", "CONTO DELLE", "LEZIONI?"],
    paroleVerdi: ["LEZIONI?"],
    opzioni: ["Su un quaderno", "Su un foglio Excel", "Me le ricordo"],
    nota: "Scrivimi solo il numero",
    cta: "RISPONDIMI IN DM",
  },
  reel: {
    ...base,
    layout: "reel",
    kicker: "Nuovo reel",
    titolo: ["Il lunedì medio di un personal trainer"],
    nota: "Lo trovi nel profilo",
    cta: "GUARDA IL REEL",
    video: "https://raw.githubusercontent.com/dariorioda77/fitclick-ig-bot/main/reel/003-lunedi/video.mp4",
  },
};

const solo = process.argv[2];
for (const [nome, spec] of Object.entries(prove)) {
  if (solo && nome !== solo) continue;
  console.log("render", nome);
  await renderStoria(spec, `out/prova-storia-${nome}.mp4`);
}
console.log("Fatto: guarda i file in out/");
