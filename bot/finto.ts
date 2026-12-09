// Contenuti di prova (BOT_FINTO=1): servono solo a testare il giro senza chiamare Claude.
import type { PostSpec, StoriaSpec } from "../remotion/tipi";

export function contenutoFinto(tipo: "post" | "storia", layout: string, sfondo: any, animazione: any): { spec: PostSpec | StoriaSpec; didascalia: string } {
  if (tipo === "post") {
    return {
      spec: {
        layout: layout as PostSpec["layout"],
        sfondo,
        parolaChiave: "PROVA",
        kicker: "Prova",
        titolo: ["CONTENUTO", "DI PROVA"],
        paroleVerdi: ["PROVA"],
        sottotitolo: "Generato senza Claude per testare il bot.",
        voci: [
          { titolo: "UNO", descrizione: "Prima voce di prova." },
          { titolo: "DUE", descrizione: "Seconda voce di prova." },
          { titolo: "TRE", descrizione: "Terza voce di prova." },
        ],
        confronto: {
          colonnaPrima: "Prima",
          righe: [
            { voce: "", prima: "Riga A", conFitclick: "Riga A con FitClick" },
            { voce: "", prima: "Riga B", conFitclick: "Riga B con FitClick" },
            { voce: "", prima: "Riga C", conFitclick: "Riga C con FitClick" },
          ],
        },
        cta: "PROVA 14 GIORNI",
      },
      didascalia: "Didascalia di prova.\n\n#personaltrainer #gestionalept #fitclick",
    };
  }
  return {
    spec: {
      layout: layout as StoriaSpec["layout"],
      sfondo,
      animazione,
      parolaChiave: "PROVA",
      confronto: {
        colonnaPrima: "Prima",
        righe: [
          { voce: "", prima: "Riga A", conFitclick: "Riga A ok" },
          { voce: "", prima: "Riga B", conFitclick: "Riga B ok" },
          { voce: "", prima: "Riga C", conFitclick: "Riga C ok" },
        ],
      },
      kicker: "Prova",
      titolo: ["STORIA", "DI PROVA"],
      paroleVerdi: ["PROVA"],
      testo: ["Generata senza Claude."],
      righe: [
        { titolo: "UNO", descrizione: "Prima riga di prova." },
        { titolo: "DUE", descrizione: "Seconda riga di prova." },
        { titolo: "TRE", descrizione: "Terza riga di prova." },
      ],
      nota: "Solo un test.",
      cta: "PROVA 14 GIORNI",
    },
    didascalia: "",
  };
}
