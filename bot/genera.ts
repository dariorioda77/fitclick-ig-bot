import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { LAYOUT_POST, LAYOUT_STORIA, type Animazione, type PostSpec, type Sfondo, type StoriaSpec } from "../remotion/tipi";

// Rotazione dei temi (uguale per post e storie, contatori separati).
export const TEMI = [
  {
    nome: "problema",
    guida:
      "Racconta UN problema concreto e quotidiano di un personal trainer, in cui si riconosca. Il titolo parla del problema, non di FitClick. FitClick compare solo come via d'uscita finale (nota o sottotitolo) e nella CTA.",
  },
  {
    nome: "soluzione",
    guida:
      "Prendi un problema concreto del PT e mostra come lo risolve UNA funzione reale di FitClick. Concreto: cosa fa il cliente, cosa non deve più fare il PT.",
  },
  {
    nome: "consiglio",
    guida:
      "Dai un consiglio pratico e utile di gestione dell'attività per un PT (organizzazione, clienti, tempo, professionalità), valido anche per chi non usa FitClick. FitClick solo come aiuto finale, in una riga.",
  },
  {
    nome: "funzione",
    guida: "Spiega UNA funzione reale di FitClick in modo chiaro: a cosa serve, come funziona, cosa cambia per il PT.",
  },
] as const;

export { LAYOUT_POST, LAYOUT_STORIA };

// ---------- storie: un formato per giorno della settimana (vedi storie.formati in config.json) ----------
// "reel" non passa da Claude: è un pezzo del reel che esce quel giorno.
export const FORMATI_STORIA = {
  consiglio: { tema: "consiglio", layouts: ["list"], guida: "CONSIGLIO DEL LUNEDÌ: 3 consigli pratici e collegati tra loro su UN aspetto della gestione dell'attività di PT, utili anche a chi non usa FitClick. Kicker tipo 'Consiglio del lunedì'." },
  ritrovi: { tema: "problema", layouts: ["parola", "minimal", "domanda", "centered"], guida: "TI RITROVI?: una scena quotidiana e precisa in cui il PT si riconosce (l'ora, il messaggio, la situazione). Si parla del problema, non di FitClick, che compare solo nella nota finale. Kicker tipo 'Ti ritrovi?'." },
  app: { tema: "funzione", layouts: ["app"], guida: "DENTRO L'APP: si vede una schermata VERA di FitClick nel telefono. Il titolo dice il vantaggio per il PT (non il nome della funzione). Kicker 'Dentro l'app'." },
  reel: { tema: "reel", layouts: ["reel"], guida: "" },
  chat: { tema: "soluzione", layouts: ["chat"], guida: "LA DOMANDA DEL CLIENTE: un cliente scrive al PT fuori orario una domanda pratica e frequente; poi si vede che con FitClick il cliente trova la risposta da solo o fa da solo. Kicker tipo 'Il cliente ti scrive'." },
  sondaggio: { tema: "sondaggio", layouts: ["sondaggio"], guida: "TU COME FAI?: una domanda al PT su come gestisce una cosa precisa del lavoro, con 3 risposte realistiche e diverse tra loro (i modi in cui lo fanno davvero i PT). Niente risposta giusta, niente FitClick nelle opzioni: serve ad aprire una conversazione in DM. Kicker 'Tu come fai?'." },
  primadopo: { tema: "soluzione", layouts: ["primadopo"], guida: "PRIMA / DOPO: come si fa oggi a mano e come si fa con FitClick, su UNA attività precisa. Finisce chiedendo di scrivere PROVA in DM." },
} as const;
export type FormatoStoria = keyof typeof FORMATI_STORIA;

// Schermate vere dell'app (public/app), con dati DEMO. da/a = scorrimento dall'alto (0-1).
export const SCHERMATE = [
  { file: "app/app-clienti.png", da: 0.1, a: 0.26, descrizione: "Gestione clienti: link di registrazione da condividere (il cliente si iscrive da solo), ricerca, elenco dei clienti con lezioni rimaste e pacchetto." },
  { file: "app/app-prenotati.png", da: 0, a: 0.25, descrizione: "Calendario della settimana con le sessioni prenotate e l'elenco di chi è prenotato a una sessione di gruppo, con i posti occupati." },
  { file: "app/app-ultima.png", da: 0, a: 0.25, descrizione: "Scheda di allenamento del cliente: esercizi con serie e recupero, timer, bottone 'Inizia l'allenamento ora' e i carichi dell'ultima volta." },
  { file: "app/app-rimanenti.png", da: 0, a: 0.25, descrizione: "Scheda del cliente: lezioni rimanenti e crediti, che si scalano da soli a ogni prenotazione." },
  { file: "app/app-progressi.png", da: 0, a: 0.25, descrizione: "Progressi del cliente: misure del corpo registrate nel tempo e massimali con il grafico." },
  { file: "app/app-pacchetto.png", da: 0, a: 0.25, descrizione: "Pacchetto del cliente: lezioni da usare entro una scadenza, storico delle lezioni aggiunte e pagamenti." },
  { file: "app/app-andamento.png", da: 0, a: 0.25, descrizione: "Andamento dell'allenamento: grafici del volume per esercizio, il cliente vede quanto sta migliorando." },
  { file: "app/app-storico.png", da: 0, a: 0.25, descrizione: "Storico di un esercizio: grafico del massimale e tutte le serie registrate, con la data." },
] as const;
export type Schermata = (typeof SCHERMATE)[number];

const FATTI = fs.readFileSync(path.join(import.meta.dirname, "fatti-fitclick.md"), "utf8");

const SISTEMA = `Sei il copywriter dei social di FitClick, gestionale in cloud per personal trainer italiani.
Scrivi contenuti Instagram (post 4:5 e storie animate) che verranno impaginati in automatico.

Tono: professionale e sobrio. Seconda persona singolare ("tu"), rivolto al personal trainer.
Frasi chiare e brevi, niente enfasi, niente punti esclamativi, niente emoji nelle grafiche, niente gergo inglese inutile.
Italiano corretto, con gli accenti giusti (è, più, perché).

Regole obbligatorie:
- Usa solo le funzioni elencate nei fatti qui sotto. Non inventare funzioni.
- Nessun numero, percentuale, prezzo o dato statistico. Nessuna testimonianza o cliente inventato.
- Mai "gratis", "gratuito", "free" o "30 giorni". La prova si chiama "prova 14 giorni".
- Nessun concorrente nominato, nessun superlativo ("il migliore", "il più completo").
- La CTA della grafica è esattamente "PROVA 14 GIORNI".
- Il titolo è MAIUSCOLO, da 2 a 3 righe, massimo 15 caratteri per riga spazi inclusi (il font è largo). Le righe insieme formano una frase che si legge da sola.
- "paroleVerdi": 1 o 2 parole del titolo (copiate esatte) da evidenziare in verde, di solito il punto chiave.
- Il "kicker" è un'etichetta corta sopra il titolo (2-4 parole), senza punto finale.

${FATTI}`;

// ---------- schemi ----------

const Voce = z.object({ titolo: z.string(), descrizione: z.string() });

const SchemaPost = z.object({
  kicker: z.string(),
  titolo: z.array(z.string()),
  paroleVerdi: z.array(z.string()),
  parolaChiave: z.string(),
  sottotitolo: z.string(),
  voci: z.array(Voce),
  colonnaPrima: z.string(),
  righeConfronto: z.array(z.object({ prima: z.string(), conFitclick: z.string() })),
  didascalia: z.string(),
  hashtag: z.array(z.string()),
});

const SchemaStoria = z.object({
  kicker: z.string(),
  titolo: z.array(z.string()),
  paroleVerdi: z.array(z.string()),
  parolaChiave: z.string(),
  testo: z.array(z.string()),
  righe: z.array(Voce),
  colonnaPrima: z.string(),
  righeConfronto: z.array(z.object({ prima: z.string(), conFitclick: z.string() })),
  nota: z.string(),
  messaggi: z.array(z.object({ da: z.enum(["cliente", "pt"]), testo: z.string() })),
  ora: z.string(),
  opzioni: z.array(z.string()),
});

// ---------- controlli ----------

const NUMERI_AMMESSI = [/14 giorni/gi, /24\/7/g];

function controllaTesto(testi: string[], errori: string[]) {
  const tutto = testi.join(" \n ");
  if (/gratis|gratuit|\bfree\b/i.test(tutto)) errori.push('Hai scritto "gratis"/"gratuito"/"free": vietato.');
  if (/30 giorni/i.test(tutto)) errori.push('"30 giorni" è vietato: la prova è di 14 giorni.');
  let senza = tutto;
  for (const r of NUMERI_AMMESSI) senza = senza.replace(r, "");
  if (/\d/.test(senza)) errori.push("Ci sono numeri: toglili (sono ammessi solo '14 giorni' e '24/7').");
  if (/trainerize|coach ?plus|revoo|truecoach/i.test(tutto)) errori.push("Hai nominato un concorrente: vietato.");
  if (/!/.test(tutto.replace(/#\S+/g, ""))) errori.push("Niente punti esclamativi: il tono è sobrio.");
}

function controllaTitolo(titolo: string[], paroleVerdi: string[], errori: string[], max = 15) {
  if (titolo.length < 2 || titolo.length > 3) errori.push(`Il titolo deve avere 2 o 3 righe (ne ha ${titolo.length}).`);
  titolo.forEach((r) => {
    if (r.length > max) errori.push(`Riga del titolo troppo lunga (${r.length} caratteri, max ${max}): "${r}".`);
  });
  const t = titolo.join(" ").toUpperCase();
  paroleVerdi.forEach((p) => {
    if (!t.includes(p.toUpperCase())) errori.push(`La parola verde "${p}" non è nel titolo.`);
  });
}

const lunghe = (lista: string[], max: number, cosa: string, errori: string[]) =>
  lista.forEach((s) => {
    if (s.length > max) errori.push(`${cosa} troppo lungo (${s.length} caratteri, max ${max}): "${s}".`);
  });

// ---------- generazione ----------

type Esito<T> = { spec: T; didascalia: string };

async function chiedi<T extends z.ZodTypeAny>(
  client: Anthropic,
  modello: string,
  schema: T,
  richiesta: string,
  verifica: (r: z.infer<T>) => string[],
): Promise<z.infer<T>> {
  const messaggi: Anthropic.MessageParam[] = [{ role: "user", content: richiesta }];
  for (let tentativo = 1; tentativo <= 4; tentativo++) {
    const risposta = await client.messages.parse({
      model: modello,
      max_tokens: 16000,
      system: SISTEMA,
      messages: messaggi,
      output_config: { format: zodOutputFormat(schema) },
    });
    if (risposta.stop_reason === "refusal") throw new Error("Claude ha rifiutato la richiesta");
    const out = risposta.parsed_output;
    if (!out) throw new Error("Risposta di Claude non leggibile");
    const errori = verifica(out);
    if (errori.length === 0) return out;
    console.log(`Tentativo ${tentativo}: da correggere ->`, errori);
    messaggi.push({ role: "assistant", content: risposta.content });
    messaggi.push({
      role: "user",
      content: `Il contenuto non rispetta queste regole, correggilo e restituiscilo completo:\n- ${errori.join("\n- ")}`,
    });
  }
  throw new Error("Dopo 4 tentativi il contenuto non rispetta ancora le regole");
}

const contesto = (precedenti: string[], richieste: string[]) =>
  [
    precedenti.length
      ? `Titoli già usati di recente (non ripeterli, cambia argomento e angolo):\n- ${precedenti.join("\n- ")}`
      : "",
    richieste.length
      ? `Il titolare ha chiesto queste modifiche alla versione precedente, rispettale:\n- ${richieste.join("\n- ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

export async function generaPost(opts: {
  modello: string;
  tema: (typeof TEMI)[number];
  layout: (typeof LAYOUT_POST)[number];
  sfondo: Sfondo;
  precedenti: string[];
  richieste: string[];
}): Promise<Esito<PostSpec>> {
  const client = new Anthropic();
  const guidaLayout = {
    numbered:
      "Layout 'numbered': titolo + sottotitolo (una riga, max 60 caratteri) + esattamente 3 voci (titolo voce max 22 caratteri MAIUSCOLO, descrizione max 50 caratteri). colonnaPrima vuota, righeConfronto vuote.",
    compare:
      "Layout 'compare': titolo + confronto a due colonne. colonnaPrima = il modo vecchio generico (es. 'Excel + WhatsApp', 'Chat e quaderno'), max 20 caratteri. Esattamente 3 righeConfronto: 'prima' (max 30 caratteri) e 'conFitclick' (max 30 caratteri), caratteristiche oggettive e verificabili. Sottotitolo vuoto, voci vuote.",
    hero: "Layout 'hero': titolo + sottotitolo (max 60 caratteri) + esattamente 3 voci-pilastro (titolo voce max 16 caratteri MAIUSCOLO, descrizione max 36 caratteri). colonnaPrima vuota, righeConfronto vuote.",
    domanda:
      "Layout 'domanda': il titolo è UNA domanda concreta che un PT si fa o che un cliente fa al PT (finisce con '?'). Il sottotitolo è la risposta breve e utile (max 70 caratteri). Voci vuote, colonnaPrima vuota, righeConfronto vuote.",
    manifesto:
      "Layout 'manifesto': titolo-frase di principio (centrato) + parolaChiave: UNA parola (max 12 caratteri) che riassume il messaggio, mostrata in bianco su blocco verde, diversa dalle parole del titolo + sottotitolo (max 70 caratteri). Voci vuote, colonnaPrima vuota, righeConfronto vuote.",
    checklist:
      "Layout 'checklist': titolo + esattamente 3 voci a spunta, cose da fare o da controllare (titolo voce max 22 caratteri MAIUSCOLO, descrizione max 50 caratteri). Sottotitolo vuoto, colonnaPrima vuota, righeConfronto vuote.",
  }[opts.layout];

  const richiesta = `Scrivi un POST Instagram per FitClick.
Tema: ${opts.tema.nome}. ${opts.tema.guida}
${guidaLayout}
Didascalia: 3-6 frasi brevi in tono sobrio, prima riga forte (si vede prima del "altro"), una sola richiesta finale (es. "Prova 14 giorni dal link in bio."). Può contenere al massimo 2 emoji sobrie. Senza hashtag nel testo.
Hashtag: da 3 a 5, in italiano, pertinenti (es. personaltrainer, gestionalept). Senza il simbolo #.

${contesto(opts.precedenti, opts.richieste)}`;

  const out = await chiedi(client, opts.modello, SchemaPost, richiesta, (r) => {
    const e: string[] = [];
    controllaTitolo(r.titolo, r.paroleVerdi, e);
    controllaTesto(
      [r.kicker, ...r.titolo, r.sottotitolo, ...r.voci.flatMap((v) => [v.titolo, v.descrizione]), r.colonnaPrima,
        ...r.righeConfronto.flatMap((x) => [x.prima, x.conFitclick]), r.didascalia, r.parolaChiave],
      e,
    );
    if (opts.layout === "domanda") {
      if (!r.titolo.join(" ").trim().endsWith("?")) e.push("Nel layout 'domanda' il titolo deve finire con '?'.");
      lunghe([r.sottotitolo], 72, "Sottotitolo", e);
      if (!r.sottotitolo.trim()) e.push("Serve il sottotitolo (la risposta).");
    } else if (opts.layout === "manifesto") {
      if (!r.parolaChiave.trim() || r.parolaChiave.length > 12 || /\s/.test(r.parolaChiave.trim()))
        e.push("parolaChiave: una sola parola, max 12 caratteri.");
      lunghe([r.sottotitolo], 72, "Sottotitolo", e);
    } else if (opts.layout === "compare") {
      if (r.righeConfronto.length !== 3) e.push("Servono esattamente 3 righeConfronto.");
      lunghe(r.righeConfronto.flatMap((x) => [x.prima, x.conFitclick]), 32, "Riga confronto", e);
      lunghe([r.colonnaPrima], 22, "colonnaPrima", e);
    } else {
      if (r.voci.length !== 3) e.push("Servono esattamente 3 voci.");
      lunghe(r.voci.map((v) => v.titolo), opts.layout === "hero" ? 16 : 22, "Titolo voce", e);
      lunghe(r.voci.map((v) => v.descrizione), opts.layout === "hero" ? 38 : 52, "Descrizione voce", e);
      lunghe([r.sottotitolo], 62, "Sottotitolo", e);
    }
    lunghe([r.kicker], 28, "Kicker", e);
    if (r.didascalia.length > 900) e.push("Didascalia troppo lunga (max 900 caratteri).");
    if (r.hashtag.length < 3 || r.hashtag.length > 5) e.push("Servono da 3 a 5 hashtag.");
    return e;
  });

  const conVoci = ["numbered", "hero", "checklist"].includes(opts.layout);
  const spec: PostSpec = {
    layout: opts.layout,
    sfondo: opts.sfondo,
    parolaChiave: opts.layout === "manifesto" ? out.parolaChiave.toUpperCase() : "",
    kicker: out.kicker,
    titolo: out.titolo.map((r) => r.toUpperCase()),
    paroleVerdi: out.paroleVerdi,
    sottotitolo: opts.layout === "compare" || opts.layout === "checklist" ? "" : out.sottotitolo,
    voci: !conVoci ? [] : out.voci.map((v) => ({ ...v, titolo: v.titolo.toUpperCase() })),
    confronto:
      opts.layout === "compare"
        ? { colonnaPrima: out.colonnaPrima, righe: out.righeConfronto.map((r) => ({ voce: "", ...r })) }
        : null,
    cta: "PROVA 14 GIORNI",
  };
  const tag = out.hashtag.map((h) => "#" + h.replace(/^#/, "").replace(/\s+/g, "")).join(" ");
  return { spec, didascalia: `${out.didascalia.trim()}\n\n${tag}` };
}

export async function generaStoria(opts: {
  modello: string;
  tema: { nome: string; guida: string };
  formato?: FormatoStoria;
  schermata?: Schermata;
  layout: (typeof LAYOUT_STORIA)[number];
  sfondo: Sfondo;
  animazione: Animazione;
  precedenti: string[];
  richieste: string[];
}): Promise<Esito<StoriaSpec>> {
  const client = new Anthropic();
  const guidaLayout = {
    centered:
      "Layout 'centered': titolo + 'testo' di 1-2 righe (max 32 caratteri ciascuna) + 'nota' (frase finale breve, max 34 caratteri). 'righe' vuote.",
    list: "Layout 'list': titolo (2 righe) + esattamente 3 'righe' (titolo max 22 caratteri MAIUSCOLO, descrizione max 38 caratteri) + 'nota' (max 34 caratteri). 'testo' vuoto.",
    minimal:
      "Layout 'minimal': stile 'una domanda veloce': titolo che è una domanda diretta al PT + 'testo' di 2-3 righe brevi (max 32 caratteri ciascuna) + 'nota' (max 34 caratteri). 'righe' vuote.",
    parola:
      "Layout 'parola': titolo corto (2 righe) + parolaChiave: UNA parola (max 11 caratteri) che appare grande in bianco su blocco verde, diversa dalle parole del titolo + 'testo' di 1-2 righe (max 30 caratteri) + 'nota' (max 34). 'righe' vuote.",
    domanda:
      "Layout 'domanda': prima compare a tutto schermo una domanda (titolo, finisce con '?'), poi sotto la risposta: 'testo' di 2-3 righe (max 30 caratteri ciascuna) + 'nota' (max 34). 'righe' vuote.",
    primadopo:
      "Layout 'primadopo': prima scena 'come si fa oggi' (colonnaPrima = etichetta breve, es. 'Oggi', 'Su WhatsApp', max 16 caratteri; 3 righeConfronto.prima, max 26 caratteri, barrate), poi la scena 'Con FitClick' con il titolo (2 righe) e 3 righeConfronto.conFitclick (max 26 caratteri) + 'nota' (max 34). 'testo' e 'righe' vuoti.",
    app: `Layout 'app': titolo (2 righe, max 14 caratteri) sopra; sotto, a sinistra del telefono, 'testo' = esattamente 3 righe brevissime (max 18 caratteri ciascuna) che dicono cosa si vede e cosa fa per il PT; 'nota' max 22 caratteri o vuota. La schermata mostra: ${opts.schermata?.descrizione ?? ""} Parla SOLO di quello che si vede, non citare i numeri o i nomi che compaiono nella schermata.`,
    chat: "Layout 'chat': 'messaggi' = 1-3 messaggi WhatsApp realistici (max 46 caratteri ciascuno, scritti come scrive davvero un cliente, minuscole e frasi brevi; tutti da 'cliente', al massimo l'ultimo da 'pt'); 'ora' = un orario serale scomodo in formato HH:MM (es. 23:14). Poi la scena 'Con FitClick': titolo (2 righe) + 'testo' 1-2 righe (max 32 caratteri) + 'nota' (max 34). 'righe' vuote.",
    sondaggio: "Layout 'sondaggio': titolo = la domanda (2-3 righe, finisce con '?'); 'opzioni' = esattamente 3 risposte brevi (max 24 caratteri, iniziale maiuscola, senza numeri davanti); 'nota' vuota. 'testo' e 'righe' vuoti.",
    reel: "",
  }[opts.layout];

  const richiesta = `Scrivi una STORIA Instagram animata (12 secondi) per FitClick. Il testo compare a blocchi: deve leggersi in pochi secondi.
${opts.formato ? `Formato della storia: ${FORMATI_STORIA[opts.formato].guida}\n` : ""}Tema: ${opts.tema.nome}. ${opts.tema.guida}
${guidaLayout}

${contesto(opts.precedenti, opts.richieste)}`;

  const out = await chiedi(client, opts.modello, SchemaStoria, richiesta, (r) => {
    const e: string[] = [];
    controllaTitolo(r.titolo, r.paroleVerdi, e, 16);
    controllaTesto(
      [r.kicker, ...r.titolo, ...r.testo, ...r.righe.flatMap((x) => [x.titolo, x.descrizione]), r.nota, r.parolaChiave,
        r.colonnaPrima, ...r.righeConfronto.flatMap((x) => [x.prima, x.conFitclick]),
        ...(opts.layout === "chat" ? r.messaggi.map((m) => m.testo) : []), ...(opts.layout === "sondaggio" ? r.opzioni : [])],
      e,
    );
    lunghe([r.kicker], 28, "Kicker", e);
    lunghe(r.testo, 34, "Riga di testo", e);
    lunghe([r.nota], 36, "Nota", e);
    if (opts.layout === "list") {
      if (r.righe.length !== 3) e.push("Servono esattamente 3 righe.");
      lunghe(r.righe.map((x) => x.titolo), 22, "Titolo riga", e);
      lunghe(r.righe.map((x) => x.descrizione), 40, "Descrizione riga", e);
    } else if (opts.layout === "primadopo") {
      if (r.righeConfronto.length !== 3) e.push("Servono esattamente 3 righeConfronto.");
      lunghe(r.righeConfronto.flatMap((x) => [x.prima, x.conFitclick]), 28, "Riga prima/dopo", e);
      lunghe([r.colonnaPrima], 18, "colonnaPrima", e);
    } else if (opts.layout === "app") {
      if (r.testo.length !== 3) e.push("'testo' deve avere esattamente 3 righe.");
      lunghe(r.testo, 18, "Riga di testo", e);
      lunghe([r.nota], 22, "Nota", e);
      if (r.titolo.length !== 2) e.push("Il titolo deve avere 2 righe.");
    } else if (opts.layout === "chat") {
      if (r.messaggi.length < 1 || r.messaggi.length > 3) e.push("Servono da 1 a 3 messaggi.");
      lunghe(r.messaggi.map((m) => m.testo), 46, "Messaggio", e);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.ora.trim())) e.push("'ora' deve essere nel formato HH:MM.");
      if (r.testo.length < 1 || r.testo.length > 2) e.push("'testo' deve avere 1 o 2 righe.");
      if (r.messaggi.slice(0, -1).some((m) => m.da === "pt")) e.push("Solo l'ultimo messaggio può essere del PT.");
    } else if (opts.layout === "sondaggio") {
      if (r.opzioni.length !== 3) e.push("Servono esattamente 3 opzioni.");
      lunghe(r.opzioni, 24, "Opzione", e);
      if (!r.titolo.join(" ").trim().endsWith("?")) e.push("Il titolo deve essere una domanda che finisce con '?'.");
    } else if (r.testo.length < 1 || r.testo.length > 3) e.push("'testo' deve avere da 1 a 3 righe.");
    if (opts.layout === "parola" && (!r.parolaChiave.trim() || r.parolaChiave.length > 11 || /\s/.test(r.parolaChiave.trim())))
      e.push("parolaChiave: una sola parola, max 11 caratteri.");
    if (opts.layout === "domanda" && !r.titolo.join(" ").trim().endsWith("?")) e.push("Il titolo deve essere una domanda che finisce con '?'.");
    return e;
  });

  return {
    spec: {
      layout: opts.layout,
      sfondo: opts.sfondo,
      animazione: opts.animazione,
      parolaChiave: opts.layout === "parola" ? out.parolaChiave.toUpperCase() : "",
      confronto:
        opts.layout === "primadopo"
          ? { colonnaPrima: out.colonnaPrima, righe: out.righeConfronto.map((x) => ({ voce: "", ...x })) }
          : null,
      kicker: out.kicker,
      titolo: out.titolo.map((r) => r.toUpperCase()),
      paroleVerdi: out.paroleVerdi,
      testo: ["list", "primadopo", "sondaggio"].includes(opts.layout) ? [] : out.testo,
      righe: opts.layout === "list" ? out.righe.map((x) => ({ ...x, titolo: x.titolo.toUpperCase() })) : [],
      nota: opts.layout === "sondaggio" ? "Scrivimi solo il numero" : out.nota,
      cta: opts.layout === "sondaggio" ? "RISPONDIMI IN DM" : opts.formato === "primadopo" ? "SCRIVIMI PROVA IN DM" : "PROVA 14 GIORNI",
      ...(opts.layout === "app" && opts.schermata ? { schermata: { file: opts.schermata.file, da: opts.schermata.da, a: opts.schermata.a } } : {}),
      ...(opts.layout === "chat" ? { messaggi: out.messaggi, ora: out.ora.trim() } : {}),
      ...(opts.layout === "sondaggio" ? { opzioni: out.opzioni } : {}),
    },
    didascalia: "",
  };
}

// ---------- reel ----------
// La didascalia del reel la scriviamo a mano (reel/<cartella>/reel.json); Claude interviene
// solo se rispondi alla mail con una modifica, e riscrive la didascalia seguendo le tue richieste.
const SchemaDidascaliaReel = z.object({ didascalia: z.string(), hashtag: z.array(z.string()) });

export async function riscriviDidascaliaReel(opts: { modello: string; titolo: string; didascalia: string; richieste: string[] }) {
  const client = new Anthropic();
  const out = await chiedi(
    client,
    opts.modello,
    SchemaDidascaliaReel,
    `Riscrivi la didascalia di un Reel FitClick intitolato "${opts.titolo}".\n\nDidascalia attuale:\n${opts.didascalia}\n\n` +
      `Il titolare ha chiesto:\n- ${opts.richieste.join("\n- ")}\n\n` +
      `Didascalia: 3-6 frasi brevi, tono sobrio, prima riga forte, una sola richiesta finale (es. "Prova 14 giorni dal link in bio."), al massimo 2 emoji. Hashtag a parte (3-5, senza #).`,
    (r) => {
      const e: string[] = [];
      controllaTesto([r.didascalia], e);
      if (r.didascalia.length > 900) e.push("Didascalia troppo lunga (max 900 caratteri).");
      if (r.hashtag.length < 3 || r.hashtag.length > 5) e.push("Servono da 3 a 5 hashtag.");
      return e;
    },
  );
  const tag = out.hashtag.map((h) => "#" + h.replace(/^#/, "").replace(/\s+/g, "")).join(" ");
  return `${out.didascalia.trim()}\n\n${tag}`;
}
