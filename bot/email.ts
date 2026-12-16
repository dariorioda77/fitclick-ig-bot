import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { RADICE, type Voce } from "./stato";
import { urlPubblico } from "./instagram";
import { crmConfigurato } from "./crm";

// Gmail: GMAIL_USER (l'indirizzo) e GMAIL_APP_PASSWORD (password per le app, non quella dell'account).
// EMAIL_DESTINATARIO: chi approva (di default lo stesso indirizzo Gmail).
const utente = () => process.env.GMAIL_USER ?? "";
const destinatario = () => process.env.EMAIL_DESTINATARIO || utente();
export const emailConfigurata = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

const trasporto = () =>
  nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: utente(), pass: process.env.GMAIL_APP_PASSWORD },
  });

const linkVideo = (rel: string) => {
  try {
    return urlPubblico(rel);
  } catch {
    return rel;
  }
};

export const tagVoce = (v: Voce) => `[FitClick #${v.id}]`;
const nomeTipo = (v: Voce) => (v.tipo === "post" ? "Post" : v.tipo === "reel" ? "Reel" : "Storia");

async function invia(oggetto: string, testo: string, allegati: { filename: string; path: string }[] = []) {
  if (!emailConfigurata()) {
    console.log(`[email non configurata] ${oggetto}\n${testo}`);
    return;
  }
  await trasporto().sendMail({ from: `Bot Instagram FitClick <${utente()}>`, to: destinatario(), subject: oggetto, text: testo, attachments: allegati });
}

export async function mandaDaApprovare(v: Voce) {
  if (crmConfigurato()) return; // si approva dal CRM, niente email
  const testi = [
    `${nomeTipo(v)} per Instagram FitClick, in uscita ${v.etichetta}.`,
    v.versione > 1 ? `Versione ${v.versione}, rifatta con le tue richieste: ${v.richieste.join(" / ")}` : "",
    v.tipo === "reel"
      ? `Video "${v.tema}". È troppo grande per l'email: lo guardi qui ${linkVideo(v.file)} . In allegato la copertina.`
      : `Tema: ${v.tema}. In allegato l'anteprima${v.tipo === "storia" ? " (video di 12 secondi)" : ""}.`,
    v.tipo !== "storia" ? `\nDIDASCALIA:\n${v.didascalia}\n` : "",
    "COME RISPONDERE (basta rispondere a questa email):",
    "  SI   -> approvato: esce da solo all'ora indicata",
    "  NO   -> scartato: non esce nulla in quello spazio",
    v.tipo === "reel"
      ? "  qualsiasi altra frase -> riscrivo la DIDASCALIA seguendo quello che scrivi (il video resta quello)"
      : "  qualsiasi altra frase -> la rifaccio seguendo quello che scrivi (es. \"parla delle schede\", \"titolo più corto\")",
    "",
    "Se non rispondi entro l'ora di uscita, non viene pubblicato nulla.",
  ];
  const allegato = v.copertina ?? v.file;
  await invia(`${tagVoce(v)} ${nomeTipo(v)} da approvare – ${v.etichetta}`, testi.filter(Boolean).join("\n"), [
    { filename: path.basename(allegato), path: path.join(RADICE, allegato) },
  ]);
}

export async function avvisa(v: Voce, cosa: string) {
  if (crmConfigurato()) return; // lo stato si vede nel CRM
  await invia(`${tagVoce(v)} ${nomeTipo(v)} ${v.etichetta}: ${cosa}`, `${cosa}\n${v.permalink ? `\nLink: ${v.permalink}` : ""}${v.errore ? `\nDettaglio: ${v.errore}` : ""}`);
}

export async function avvisoGenerico(oggetto: string, testo: string) {
  await invia(`[FitClick bot] ${oggetto}`, testo);
}

export type Risposta = { messageId: string; idVoce: string; testo: string };

// Prende solo la parte scritta da te, senza il messaggio citato sotto.
export function primaParte(testo: string) {
  const righe: string[] = [];
  for (const r of testo.replace(/\r/g, "").split("\n")) {
    if (/^\s*>/.test(r) || /^(Il giorno|On |Il .* ha scritto|-----|Da: |From: |Inviato da)/.test(r.trim())) break;
    righe.push(r);
  }
  return righe.join("\n").trim();
}

export type Decisione = { tipo: "si" } | { tipo: "no" } | { tipo: "modifica"; richiesta: string } | { tipo: "vuota" };

export function interpreta(testo: string): Decisione {
  const t = testo.trim();
  if (!t) return { tipo: "vuota" };
  const n = t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z\s]/g, " ").trim();
  if (/^(si|ok|okay|approvo|approvato|approvata|va bene|vai|pubblica|perfetto)(\s|$)/.test(n) && n.split(/\s+/).length <= 3)
    return { tipo: "si" };
  if (/^(no|scarta|scartato|scartata|non pubblicare|annulla)(\s|$)/.test(n) && n.split(/\s+/).length <= 3) return { tipo: "no" };
  return { tipo: "modifica", richiesta: t.slice(0, 500) };
}

// Legge le risposte arrivate negli ultimi giorni dal tuo indirizzo.
export async function leggiRisposte(giaLette: Set<string>): Promise<Risposta[]> {
  if (!emailConfigurata()) return [];
  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: utente(), pass: process.env.GMAIL_APP_PASSWORD! },
    logger: false,
  });
  await client.connect();
  const out: Risposta[] = [];
  try {
    const caselle = await client.list();
    const tutta = caselle.find((c) => c.specialUse === "\\All")?.path ?? "INBOX";
    const lock = await client.getMailboxLock(tutta);
    try {
      const uids = await client.search({ since: new Date(Date.now() - 10 * 86400000), subject: "FitClick #" }, { uid: true });
      if (uids && uids.length) {
        for await (const m of client.fetch(uids, { source: true, envelope: true }, { uid: true })) {
          const mid = m.envelope?.messageId ?? `uid-${m.uid}`;
          if (giaLette.has(mid)) continue;
          const mittente = (m.envelope?.from?.[0]?.address ?? "").toLowerCase();
          const oggetto = m.envelope?.subject ?? "";
          const match = oggetto.match(/FitClick #([PSR]\d{8}-[a-z0-9]{4})/);
          // Solo risposte (Re:) scritte da chi approva, non le email del bot stesso.
          if (!match || !/^\s*(re|r|ris|fw|i)\s*:/i.test(oggetto) || mittente !== destinatario().toLowerCase()) continue;
          const parsed = await simpleParser(m.source as Buffer);
          out.push({ messageId: mid, idVoce: match[1], testo: primaParte(parsed.text ?? "") });
        }
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }
  return out;
}

export const esisteFile = (rel: string) => fs.existsSync(path.join(RADICE, rel));
