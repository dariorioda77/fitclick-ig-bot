import React from "react";
import { Composition, Still } from "remotion";
import { Post } from "./Post";
import { Storia, STORIA_FPS, STORIA_FRAME } from "./Storia";
import { PostSpec, StoriaSpec } from "./tipi";

// Esempi usati solo nello Studio: il bot passa sempre i testi veri.
const postEsempio: PostSpec = {
  layout: "numbered",
  sfondo: "alone-destra",
  parolaChiave: "",
  kicker: "Prenotazioni",
  titolo: ["I CLIENTI", "PRENOTANO", "DA SOLI"],
  paroleVerdi: ["DA SOLI"],
  sottotitolo: "Il calendario si aggiorna senza un messaggio.",
  voci: [
    { titolo: "PRENOTAZIONI 24/7", descrizione: "Il cliente sceglie l'orario dal suo portale." },
    { titolo: "CREDITI AUTOMATICI", descrizione: "Ogni sessione scala il pacchetto da sola." },
    { titolo: "PROMEMORIA", descrizione: "Conferme e reminder partono in automatico." },
  ],
  confronto: null,
  cta: "PROVA 14 GIORNI",
};

const storiaEsempio: StoriaSpec = {
  layout: "centered",
  sfondo: "griglia",
  animazione: "sale",
  parolaChiave: "",
  confronto: null,
  kicker: "Una domanda veloce",
  titolo: ["QUANTE", "LEZIONI MI", "RIMANGONO?"],
  paroleVerdi: ["RIMANGONO?"],
  testo: ["Il cliente lo vede da solo,", "nel suo portale."],
  righe: [],
  nota: "Tu non rispondi più.",
  cta: "PROVA 14 GIORNI",
};

export const Root: React.FC = () => (
  <>
    <Still id="Post" component={Post as React.FC<any>} width={1080} height={1350} defaultProps={{ spec: postEsempio }} />
    <Composition
      id="Storia"
      component={Storia as React.FC<any>}
      width={1080}
      height={1920}
      fps={STORIA_FPS}
      durationInFrames={STORIA_FRAME}
      defaultProps={{ spec: storiaEsempio }}
    />
  </>
);
