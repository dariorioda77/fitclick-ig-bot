import fs from "node:fs";
import path from "node:path";
import { RADICE, type Voce } from "./stato";

// Instagram Graph API (account professionale collegato a una Pagina Facebook).
// IG_USER_ID: id dell'account Instagram; IG_ACCESS_TOKEN: token con instagram_content_publish.
// IG_USER_ID è facoltativo: se manca lo ricavo dal token (Pagine collegate all'utente/utente di sistema).
export const instagramConfigurato = () => Boolean(process.env.IG_ACCESS_TOKEN);

let idCache: string | null = process.env.IG_USER_ID || null;
async function idInstagram(versione: string): Promise<string> {
  if (idCache) return idCache;
  const r = await graph(versione, "GET", "me/accounts", { fields: "name,instagram_business_account{id,username}" });
  const conIg = (r.data ?? []).filter((p: any) => p.instagram_business_account);
  if (conIg.length !== 1)
    throw new Error(
      conIg.length === 0
        ? "Il token non vede nessuna Pagina con un account Instagram collegato"
        : `Il token vede più account Instagram (${conIg.map((p: any) => "@" + p.instagram_business_account.username).join(", ")}): imposta IG_USER_ID`,
    );
  idCache = conIg[0].instagram_business_account.id as string;
  return idCache;
}

const attendi = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function graph(versione: string, metodo: "GET" | "POST", percorso: string, params: Record<string, string> = {}) {
  const url = new URL(`https://graph.facebook.com/${versione}/${percorso}`);
  const corpo = new URLSearchParams({ ...params, access_token: process.env.IG_ACCESS_TOKEN! });
  let res: Response;
  if (metodo === "GET") {
    corpo.forEach((v, k) => url.searchParams.set(k, v));
    res = await fetch(url);
  } else {
    res = await fetch(url, { method: "POST", body: corpo });
  }
  const json = (await res.json()) as any;
  if (!res.ok || json.error) throw new Error(`Instagram ${percorso}: ${json.error?.message ?? res.status}`);
  return json;
}

async function aspettaPronto(versione: string, container: string) {
  for (let i = 0; i < 120; i++) {
    const s = await graph(versione, "GET", container, { fields: "status_code,status" });
    if (s.status_code === "FINISHED") return;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error(`Instagram ha rifiutato il file: ${s.status ?? s.status_code}`);
    await attendi(5000);
  }
  throw new Error("Instagram non ha finito di elaborare il file in tempo");
}

// URL pubblico del file nel repository GitHub (serve a Instagram per scaricare l'immagine).
export const urlPubblico = (rel: string) => {
  const repo = process.env.GITHUB_REPOSITORY;
  const ramo = process.env.GITHUB_REF_NAME || "main";
  if (!repo) throw new Error("GITHUB_REPOSITORY mancante: il file non ha un indirizzo pubblico");
  return `https://raw.githubusercontent.com/${repo}/${ramo}/${rel.split(path.sep).join("/")}`;
};

async function caricaVideo(versione: string, container: string, uri: string | undefined, rel: string) {
  const dati = fs.readFileSync(path.join(RADICE, rel));
  const up = await fetch(uri ?? `https://rupload.facebook.com/ig-api-upload/${versione}/${container}`, {
    method: "POST",
    headers: { Authorization: `OAuth ${process.env.IG_ACCESS_TOKEN}`, offset: "0", file_size: String(dati.length) },
    body: dati,
  });
  if (!up.ok) throw new Error(`Caricamento video fallito: ${up.status} ${await up.text()}`);
}

export async function pubblica(v: Voce, versione: string): Promise<{ id: string; permalink?: string }> {
  const ig = await idInstagram(versione);
  let container: string;

  if (v.tipo === "post") {
    const url = urlPubblico(v.file);
    const prova = await fetch(url, { method: "HEAD" });
    if (!prova.ok) throw new Error(`L'immagine non è ancora raggiungibile (${prova.status}): ${url}`);
    container = (await graph(versione, "POST", `${ig}/media`, { image_url: url, caption: v.didascalia })).id;
  } else if (v.tipo === "reel") {
    // Reel: video caricato direttamente, copertina da indirizzo pubblico.
    const cover = urlPubblico(v.copertina!);
    const prova = await fetch(cover, { method: "HEAD" });
    if (!prova.ok) throw new Error(`La copertina non è ancora raggiungibile (${prova.status}): ${cover}`);
    const sessione = await graph(versione, "POST", `${ig}/media`, {
      media_type: "REELS",
      upload_type: "resumable",
      caption: v.didascalia,
      cover_url: cover,
      share_to_feed: "true",
    });
    container = sessione.id;
    await caricaVideo(versione, container, sessione.uri, v.file);
  } else {
    // Storia video: caricamento diretto dei byte (non serve un indirizzo pubblico).
    const sessione = await graph(versione, "POST", `${ig}/media`, { media_type: "STORIES", upload_type: "resumable" });
    container = sessione.id;
    await caricaVideo(versione, container, sessione.uri, v.file);
  }

  await aspettaPronto(versione, container);
  const pubblicato = await graph(versione, "POST", `${ig}/media_publish`, { creation_id: container });
  let permalink: string | undefined;
  try {
    permalink = (await graph(versione, "GET", pubblicato.id, { fields: "permalink" })).permalink;
  } catch {
    /* le storie a volte non hanno permalink: non è un errore */
  }
  return { id: pubblicato.id, permalink };
}

// Controllo innocuo: legge nome utente e tipo account (non pubblica nulla).
export async function verificaAccount(versione: string) {
  const id = await idInstagram(versione);
  return { id, ...(await graph(versione, "GET", id, { fields: "username,name" })) };
}
