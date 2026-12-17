// Approvazioni dal CRM di Dielle Consulting (https://ods-click.onrender.com/crm, scheda FitClick > Instagram).
// A ogni giro il bot manda al CRM la sua coda e riceve le decisioni prese nel frattempo
// (approva / scarta / modifica). Al posto delle email: le email restano solo se il CRM non è configurato.
//
// Segreti su GitHub: CRM_KEY = la chiave dei webhook che trovi nelle impostazioni del CRM.
// CRM_URL è facoltativo (di default l'indirizzo qui sotto).
import { urlPubblico } from "./instagram";
import type { Stato, Voce } from "./stato";

const NOMI_FORMATO: Record<string, string> = {
  consiglio: "Consiglio del lunedì",
  ritrovi: "Ti ritrovi?",
  app: "Dentro l'app",
  reel: "Anteprima del reel",
  chat: "La domanda del cliente",
  sondaggio: "Tu come fai?",
  primadopo: "Prima / Dopo",
};

const BASE = () => (process.env.CRM_URL || "https://ods-click.onrender.com").replace(/\/+$/, "");
// Va bene anche l'indirizzo intero copiato dal CRM (".../webhook/lead?chiave=XYZ"): si prende solo la chiave.
const chiave = () => {
  const k = (process.env.CRM_KEY ?? "").trim();
  const m = k.match(/chiave=([^&\s]+)/);
  return decodeURIComponent(m ? m[1] : k).trim();
};
export const crmConfigurato = () => Boolean(chiave());

export type DecisioneCrm = { id: string; versione: number; decisione: "si" | "no" | "modifica"; richiesta: string; quando: string };

const url = (rel?: string) => {
  if (!rel) return "";
  try {
    return urlPubblico(rel);
  } catch {
    return "";
  }
};

// Le versioni vecchie, rifatte su tua richiesta, il CRM le nasconde.
function sostituite(stato: Stato) {
  const out = new Map<string, number>();
  for (const v of stato.voci) {
    const nuova = stato.voci.find((x) => x !== v && x.tipo === v.tipo && x.quando === v.quando && x.versione > v.versione);
    if (nuova && v.stato === "scartato") out.set(v.id, nuova.versione);
  }
  return out;
}

function perIlCrm(v: Voce, sostituitaDa?: number) {
  const reel = v.tipo === "reel";
  return {
    id: v.id,
    tipo: v.tipo,
    quando: v.quando,
    etichetta: v.etichetta,
    stato: v.stato,
    tema: reel ? v.tema : `${v.formato ? NOMI_FORMATO[v.formato] ?? v.formato : v.tema}${"titolo" in (v.spec ?? {}) ? " · " + (v.spec as { titolo: string[] }).titolo.join(" ") : ""}`,
    didascalia: v.didascalia,
    anteprima: url(reel ? v.copertina : v.file),
    video: reel ? url(v.file) : "",
    versione: v.versione,
    richieste: v.richieste,
    permalink: v.permalink ?? "",
    errore: sostituitaDa ? `Sostituito dalla versione ${sostituitaDa}` : v.errore ?? "",
  };
}

// Manda la coda (ultime 2 settimane e quello che deve ancora uscire) e restituisce le decisioni.
export async function sincronizzaCrm(stato: Stato, ora: Date): Promise<DecisioneCrm[]> {
  const da = ora.getTime() - 14 * 86400000;
  const vecchie = sostituite(stato);
  const voci = stato.voci.filter((v) => new Date(v.quando).getTime() > da).map((v) => perIlCrm(v, vecchie.get(v.id)));
  let ultimoErrore: Error | undefined;
  // Il servizio del CRM può essere lento a svegliarsi: tre tentativi.
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(`${BASE()}/api/crm/instagram/bot`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CRM-Key": chiave() },
        body: JSON.stringify({ voci }),
        signal: AbortSignal.timeout(60000),
      });
      if (r.status === 404) throw new Error("il CRM non riconosce la chiave (CRM_KEY diversa dalla chiave dei webhook?)");
      if (!r.ok) throw new Error(`il CRM ha risposto ${r.status}`);
      const j = (await r.json()) as { decisioni?: DecisioneCrm[] };
      return j.decisioni ?? [];
    } catch (e) {
      ultimoErrore = e as Error;
      if (/chiave/.test(ultimoErrore.message)) break;
      await new Promise((ok) => setTimeout(ok, 5000 * (i + 1)));
    }
  }
  throw ultimoErrore ?? new Error("CRM non raggiungibile");
}
