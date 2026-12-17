// Un "giro" del bot. Gira ogni 30 minuti su GitHub Actions:
// 1) legge le tue decisioni dal CRM (o, se il CRM non è configurato, le risposte email SI / NO / modifiche)
// 2) segna come scaduto quello che non hai approvato in tempo
// 3) prepara i contenuti dei prossimi giorni e te li manda da approvare
// 4) pubblica quelli approvati quando arriva la loro ora
// 5) scrive tutto in coda/stato.json e REGISTRO.md
import fs from "node:fs";
import path from "node:path";
import { CODA, codiceCasuale, leggiStato, registra, salvaStato, RADICE, type Stato, type Voce } from "./stato";
import { etichetta, giornoSettimana, slotTra, type Config, type Slot } from "./tempo";
import { generaPost, generaStoria, riscriviDidascaliaReel, FORMATI_STORIA, LAYOUT_POST, LAYOUT_STORIA, SCHERMATE, TEMI, type FormatoStoria } from "./genera";
import { elencaReel } from "./reel";
import { renderPost, renderStoria } from "./render";
import { avvisa, avvisoGenerico, emailConfigurata, interpreta, leggiRisposte, mandaDaApprovare, type Decisione } from "./email";
import { crmConfigurato, sincronizzaCrm } from "./crm";
import { instagramConfigurato, pubblica, urlPubblico } from "./instagram";
import { contenutoFinto } from "./finto";
import { ANIMAZIONI, SFONDI, type PostSpec, type StoriaSpec } from "../remotion/tipi";

// Sceglie l'elemento n-esimo di una lista rimescolata a ogni giro completo,
// così l'ordine cambia e due contenuti di fila non hanno mai la stessa variante.
function permuta(len: number, giro: number, sale: number) {
  const idx = Array.from({ length: len }, (_, i) => i);
  let seme = (giro + 1) * 2654435761 + sale * 97;
  const rnd = () => ((seme = (seme * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let i = len - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}
export function scegli<T>(lista: readonly T[], n: number, sale: number): T {
  const len = lista.length;
  const giro = Math.floor(n / len);
  const perm = permuta(len, giro, sale);
  if (giro > 0) {
    const prima = permuta(len, giro - 1, sale);
    if (perm[0] === prima[len - 1]) [perm[0], perm[1]] = [perm[1], perm[0]];
  }
  return lista[perm[n % len]];
}

const cfg: Config = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "config.json"), "utf8"));
const ORA = process.env.BOT_ORA ? new Date(process.env.BOT_ORA) : new Date(); // BOT_ORA solo per le prove
const FINTO = process.env.BOT_FINTO === "1"; // prove senza Claude
const IG_FINTO = process.env.IG_FINTO === "1"; // prove senza Instagram

const titoloDi = (v: Voce) => (v.spec as PostSpec | StoriaSpec).titolo.join(" ");

// Reel: niente generazione, prende il prossimo video pronto nella cartella reel/ (a rotazione).
async function creaReel(stato: Stato, quando: Date, richieste: string[], vecchia?: Voce) {
  const pronti = elencaReel();
  if (pronti.length === 0) throw new Error("nessun reel pronto nella cartella reel/ del repository");
  const n = stato.contatori.reel ?? 0;
  const r = vecchia ? pronti.find((p) => p.cartella === vecchia.cartellaReel) ?? pronti[n % pronti.length] : pronti[n % pronti.length];
  let didascalia = vecchia ? vecchia.didascalia : r.didascalia;
  if (richieste.length && !FINTO) didascalia = await riscriviDidascaliaReel({ modello: cfg.modello, titolo: r.titolo, didascalia, richieste });
  const giorno = quando.toISOString().slice(0, 10).replace(/-/g, "");
  const adesso = new Date().toISOString();
  const voce: Voce = {
    id: `R${giorno}-${codiceCasuale()}`,
    tipo: "reel",
    quando: quando.toISOString(),
    etichetta: etichetta(quando, cfg.fuso),
    stato: "in_attesa",
    tema: r.titolo,
    layout: "reel",
    spec: { titolo: [r.titolo] } as any,
    didascalia,
    file: r.video,
    copertina: r.copertina,
    cartellaReel: r.cartella,
    versione: (vecchia?.versione ?? 0) + 1,
    richieste,
    creato: adesso,
    aggiornato: adesso,
  };
  if (!vecchia) stato.contatori.reel = n + 1;
  stato.voci.push(voce);
  await mandaDaApprovare(voce);
  registra(`Preparato reel ${voce.id} per ${voce.etichetta}: "${r.titolo}" (${r.cartella}, versione ${voce.versione}) – mandato da approvare`);
  return voce;
}

// Formato della storia di quel giorno, da storie.formati in config.json (es. "lunedi": "consiglio").
const formatoDelGiorno = (quando: Date): FormatoStoria | undefined => {
  const f = cfg.storie.formati?.[giornoSettimana(quando, cfg.fuso)];
  return f && f in FORMATI_STORIA ? (f as FormatoStoria) : undefined;
};
const stessoGiorno = (a: Date, b: Date) => etichetta(a, cfg.fuso).slice(0, 9) === etichetta(b, cfg.fuso).slice(0, 9);
const TEMA_SONDAGGIO = { nome: "sondaggio", guida: "Coinvolgi il PT con una domanda vera sul suo modo di lavorare: deve venirgli voglia di rispondere." };

async function creaContenuto(stato: Stato, slot: { tipo: Voce["tipo"]; quando: Date }, richieste: string[], vecchia?: Voce) {
  if (slot.tipo === "reel") return creaReel(stato, slot.quando, richieste, vecchia);
  const tipo = slot.tipo;
  const n = vecchia ? stato.contatori[tipo] - 1 : stato.contatori[tipo];

  // storie: formato del giorno; il giovedì è l'anteprima del reel che esce lo stesso giorno
  let formato: FormatoStoria | undefined = tipo === "storia" ? ((vecchia?.formato as FormatoStoria) ?? formatoDelGiorno(slot.quando)) : undefined;
  let reelDelGiorno: Voce | undefined;
  if (formato === "reel") {
    reelDelGiorno = stato.voci
      .filter((v) => v.tipo === "reel" && v.stato !== "scartato" && stessoGiorno(new Date(v.quando), slot.quando))
      .at(-1);
    if (!reelDelGiorno) formato = "ritrovi"; // nessun reel quel giorno: storia normale
  }
  const fmt = formato ? FORMATI_STORIA[formato] : undefined;
  const nf = formato ? stato.voci.filter((v) => v.tipo === "storia" && v.formato === formato && v.id !== vecchia?.id && v.versione === 1).length : n;

  const tema =
    (vecchia && TEMI.find((t) => t.nome === vecchia.tema)) ||
    (fmt ? (fmt.tema === "sondaggio" ? TEMA_SONDAGGIO : fmt.tema === "reel" ? { nome: "reel", guida: "" } : TEMI.find((t) => t.nome === fmt.tema)!) : undefined) ||
    TEMI[((n % TEMI.length) + TEMI.length) % TEMI.length];
  const layouts = tipo === "post" ? LAYOUT_POST : fmt ? fmt.layouts : LAYOUT_STORIA;
  const layout = vecchia ? (vecchia.layout as any) : fmt ? fmt.layouts[nf % fmt.layouts.length] : scegli(layouts, n, tipo === "post" ? 1 : 2);
  const sfondo = vecchia ? (vecchia.spec as PostSpec).sfondo : scegli(SFONDI, n, tipo === "post" ? 7 : 8);
  const animazione = vecchia && tipo === "storia" ? (vecchia.spec as StoriaSpec).animazione : scegli(ANIMAZIONI, n, 13);
  const schermata =
    layout === "app"
      ? (vecchia && SCHERMATE.find((x) => x.file === (vecchia.spec as StoriaSpec).schermata?.file)) || SCHERMATE[nf % SCHERMATE.length]
      : undefined;
  const precedenti = stato.voci
    .filter((v) => v.tipo === tipo && v.id !== vecchia?.id && (!formato || v.formato === formato))
    .slice(-8)
    .map(titoloDi);

  const giorno = new Date(slot.quando).toISOString().slice(0, 10).replace(/-/g, "");
  const id = `${tipo === "post" ? "P" : "S"}${giorno}-${codiceCasuale()}`;
  const cartella = path.join(CODA, id);
  fs.mkdirSync(cartella, { recursive: true });
  const nomeFile = tipo === "post" ? "post.jpg" : "storia.mp4";

  let spec: PostSpec | StoriaSpec;
  let didascalia = "";
  if (formato === "reel" && reelDelGiorno) {
    const titoloReel = (reelDelGiorno.spec as { titolo: string[] }).titolo.join(" ");
    spec = {
      layout: "reel",
      sfondo,
      animazione,
      kicker: "Nuovo reel",
      titolo: [titoloReel],
      paroleVerdi: [],
      parolaChiave: "",
      testo: [],
      righe: [],
      confronto: null,
      nota: "Lo trovi nel profilo",
      cta: "GUARDA IL REEL",
      video: urlPubblico(reelDelGiorno.file),
    };
  } else if (FINTO) {
    ({ spec, didascalia } = contenutoFinto(tipo, layout, sfondo, animazione));
    if (schermata) (spec as StoriaSpec).schermata = { file: schermata.file, da: schermata.da, a: schermata.a };
  } else if (tipo === "post") {
    ({ spec, didascalia } = await generaPost({ modello: cfg.modello, tema: tema as (typeof TEMI)[number], layout, sfondo, precedenti, richieste }));
  } else {
    ({ spec, didascalia } = await generaStoria({ modello: cfg.modello, tema, formato, schermata, layout, sfondo, animazione, precedenti, richieste }));
  }

  const file = path.join(cartella, nomeFile);
  if (tipo === "post") await renderPost(spec as PostSpec, file);
  else await renderStoria(spec as StoriaSpec, file);
  fs.writeFileSync(path.join(cartella, "contenuto.json"), JSON.stringify({ spec, didascalia }, null, 2));

  const adesso = new Date().toISOString();
  const voce: Voce = {
    id,
    tipo,
    quando: slot.quando.toISOString(),
    etichetta: etichetta(slot.quando, cfg.fuso),
    stato: "in_attesa",
    tema: tema.nome,
    layout,
    spec,
    didascalia,
    file: path.relative(RADICE, file).split(path.sep).join("/"),
    ...(formato ? { formato } : {}),
    ...(reelDelGiorno ? { cartellaReel: reelDelGiorno.cartellaReel } : {}),
    versione: (vecchia?.versione ?? 0) + 1,
    richieste,
    creato: adesso,
    aggiornato: adesso,
  };
  if (!vecchia) stato.contatori[tipo]++;
  stato.voci.push(voce);
  await mandaDaApprovare(voce);
  registra(`Creato ${tipo} ${id} per ${voce.etichetta} (${formato ? `formato ${formato}, ` : ""}tema ${tema.nome}, layout ${layout}, sfondo ${sfondo}${tipo === "storia" ? ", animazione " + animazione : ""}, versione ${voce.versione}): "${titoloDi(voce)}" – mandato da approvare`);
  return voce;
}

async function leggiDecisioni(stato: Stato) {
  if (crmConfigurato()) {
    for (const r of await sincronizzaCrm(stato, ORA)) {
      // ogni decisione si applica una volta sola: se rifare il contenuto non riesce, si aspetta una decisione nuova
      const chiave = `crm:${r.id}:${r.versione}:${r.quando}`;
      if (stato.risposteLette.includes(chiave)) continue;
      stato.risposteLette.push(chiave);
      const v = stato.voci.find((x) => x.id === r.id);
      if (!v || v.versione !== r.versione) {
        registra(`Decisione del CRM su ${r.id} ignorata: è una versione superata o non esiste più`);
        continue;
      }
      if (v.stato !== "in_attesa") continue;
      const d: Decisione = r.decisione === "modifica" ? { tipo: "modifica", richiesta: r.richiesta.slice(0, 500) } : { tipo: r.decisione };
      await applica(stato, v, d, "dal CRM");
    }
    return;
  }
  const lette = new Set(stato.risposteLette);
  const risposte = await leggiRisposte(lette);
  for (const r of risposte) {
    stato.risposteLette.push(r.messageId);
    const v = stato.voci.find((x) => x.id === r.idVoce);
    if (!v) {
      registra(`Risposta a ${r.idVoce} ignorata: è una versione superata o non esiste più`);
      continue;
    }
    if (!["in_attesa", "approvato"].includes(v.stato)) {
      registra(`Risposta a ${v.id} ignorata: è già "${v.stato}"`);
      continue;
    }
    await applica(stato, v, interpreta(r.testo), "via email");
  }
}

async function applica(stato: Stato, v: Voce, d: Decisione, da: string) {
  {
    v.aggiornato = new Date().toISOString();
    if (d.tipo === "si") {
      v.stato = "approvato";
      v.errore = undefined;
      registra(`Approvato ${v.id} (${v.etichetta}) ${da}`);
      await avvisa(v, `approvato, uscirà ${v.etichetta}${cfg.pubblicazioneAttiva ? "" : " (MODALITÀ PROVA: non verrà pubblicato davvero)"}`);
    } else if (d.tipo === "no") {
      v.stato = "scartato";
      registra(`Scartato ${v.id} (${v.etichetta}) ${da}`);
      // se scarti il reel, la storia che lo annuncia quel giorno non ha più senso
      if (v.tipo === "reel")
        for (const s of stato.voci.filter((x) => x.tipo === "storia" && x.formato === "reel" && x.cartellaReel === v.cartellaReel && x.quando === v.quando && ["in_attesa", "approvato"].includes(x.stato))) {
          s.stato = "scartato";
          s.errore = "Scartata perché hai scartato il reel che annunciava";
          registra(`Scartato ${s.id}: annunciava il reel ${v.id}, scartato`);
        }
    } else if (d.tipo === "modifica") {
      if (new Date(v.quando) <= ORA) {
        registra(`Richiesta di modifica per ${v.id} arrivata dopo l'ora di uscita: ignorata`);
        return;
      }
      if (v.versione >= 5) {
        registra(`Troppe versioni per ${v.id}: non lo rifaccio più`);
        await avvisa(v, "ho già fatto 5 versioni: rispondi SI o NO all'ultima");
        return;
      }
      v.stato = "scartato";
      registra(`Rifaccio ${v.id} con la richiesta: "${d.richiesta}"`);
      try {
        await creaContenuto(stato, { tipo: v.tipo, quando: new Date(v.quando) }, [...v.richieste, d.richiesta], v);
      } catch (e) {
        v.stato = "in_attesa";
        v.errore = `Non sono riuscito a rifarlo (${(e as Error).message}): questa versione resta valida, approvala o scartala.`;
        registra(`Errore nel rifare ${v.id}: ${(e as Error).message}`);
        await avvisa(v, `non sono riuscito a rifarlo (${(e as Error).message}). La versione precedente resta valida: rispondi SI o NO.`);
      }
    }
  }
}

async function pubblicaPronti(stato: Stato) {
  for (const v of stato.voci) {
    const quando = new Date(v.quando);
    if (quando > ORA) continue;
    if (v.stato === "in_attesa") {
      v.stato = "scaduto";
      registra(`Scaduto ${v.id} (${v.etichetta}): nessuna approvazione arrivata in tempo`);
      await avvisa(v, "non approvato in tempo: non è stato pubblicato");
      continue;
    }
    if (v.stato !== "approvato") continue;
    if (ORA.getTime() - quando.getTime() > cfg.ritardoMassimoOre * 3600000) {
      v.stato = "scaduto";
      registra(`Scaduto ${v.id}: il bot non è riuscito a pubblicarlo entro ${cfg.ritardoMassimoOre} ore`);
      await avvisa(v, `non pubblicato: troppo in ritardo (oltre ${cfg.ritardoMassimoOre} ore)`);
      continue;
    }
    if (!cfg.pubblicazioneAttiva) {
      v.stato = "pubblicato";
      v.errore = "MODALITÀ PROVA: non inviato a Instagram";
      registra(`[PROVA] ${v.id} sarebbe stato pubblicato ora (${v.etichetta}); pubblicazione disattivata in config.json`);
      await avvisa(v, "MODALITÀ PROVA: sarebbe uscito adesso, ma la pubblicazione è spenta");
      continue;
    }
    try {
      let esito: { id: string; permalink?: string };
      if (IG_FINTO) esito = { id: "finto-" + v.id, permalink: "https://www.instagram.com/" };
      else if (!instagramConfigurato()) throw new Error("IG_USER_ID / IG_ACCESS_TOKEN mancanti");
      else esito = await pubblica(v, cfg.graphApiVersione);
      v.stato = "pubblicato";
      v.igMediaId = esito.id;
      v.permalink = esito.permalink;
      v.errore = undefined;
      registra(`PUBBLICATO ${v.tipo} ${v.id} (${v.etichetta}) – media ${esito.id}${esito.permalink ? " – " + esito.permalink : ""}`);
      await avvisa(v, "pubblicato su Instagram");
    } catch (e) {
      v.errore = (e as Error).message;
      registra(`Errore di pubblicazione ${v.id}: ${v.errore} (riprovo al prossimo giro)`);
      // resta "approvato": riprova al giro successivo, fino al ritardo massimo
    }
  }
}

async function preparaProssimi(stato: Stato) {
  const fine = new Date(ORA.getTime() + cfg.anticipoGiorni * 86400000);
  const slots: Slot[] = slotTra(cfg, ORA, fine);
  for (const s of slots) {
    const esiste = stato.voci.some((v) => v.tipo === s.tipo && v.quando === s.quando.toISOString());
    if (esiste) continue;
    try {
      await creaContenuto(stato, s, []);
    } catch (e) {
      const msg = (e as Error).message;
      registra(`Errore nel creare ${s.tipo} per ${etichetta(s.quando, cfg.fuso)}: ${msg} (riprovo al prossimo giro)`);
      const chiave = `errore-${s.tipo}-${s.quando.toISOString()}`;
      if (!stato.risposteLette.includes(chiave)) {
        stato.risposteLette.push(chiave);
        await avvisoGenerico(`errore nel preparare ${s.tipo} del ${etichetta(s.quando, cfg.fuso)}`, msg);
      }
    }
    salvaStato(stato);
  }
}

async function main() {
  if (!cfg.botAttivo) {
    console.log("Bot spento (botAttivo=false in bot/config.json). Non faccio nulla.");
    return;
  }
  if (!FINTO && !process.env.ANTHROPIC_API_KEY) {
    console.log("Manca ANTHROPIC_API_KEY: il bot aspetta che finisci la configurazione. Non faccio nulla.");
    return;
  }
  if (!FINTO && !crmConfigurato() && !emailConfigurata()) {
    console.log("Manca CRM_KEY (o GMAIL_USER / GMAIL_APP_PASSWORD): senza non posso chiederti l'approvazione. Non faccio nulla.");
    return;
  }
  const stato = leggiStato();
  try {
    await leggiDecisioni(stato);
  } catch (e) {
    registra(`Errore nel leggere le decisioni ${crmConfigurato() ? "dal CRM" : "dalle email"}: ${(e as Error).message}`);
  }
  salvaStato(stato);
  await pubblicaPronti(stato);
  salvaStato(stato);
  await preparaProssimi(stato);
  salvaStato(stato);
  if (crmConfigurato()) {
    // manda al CRM i contenuti nuovi e gli stati aggiornati (approvato, pubblicato...)
    try {
      await sincronizzaCrm(stato, ORA);
    } catch (e) {
      registra(`Errore nel mandare la coda al CRM: ${(e as Error).message}`);
    }
  }
  console.log(
    "Coda:",
    stato.voci.filter((v) => new Date(v.quando) > new Date(ORA.getTime() - 86400000)).map((v) => `${v.id} ${v.stato} ${v.etichetta}`),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
