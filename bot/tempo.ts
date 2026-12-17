// Calcolo degli orari nel fuso italiano (gestisce da solo ora legale/solare).

export type Config = {
  botAttivo: boolean;
  pubblicazioneAttiva: boolean;
  fuso: string;
  post: { attivo: boolean; giorniSettimana: string[]; ora: string };
  storie: { attivo: boolean; ogniGiorni: number; ora: string; dataPartenza: string; formati?: Record<string, string> };
  reel?: { attivo: boolean; giorniSettimana: string[]; ora: string };
  anticipoGiorni: number;
  ritardoMassimoOre: number;
  modello: string;
  graphApiVersione: string;
};

export type Slot = { tipo: "post" | "storia" | "reel"; quando: Date; dataLocale: string };

const GIORNI = ["domenica", "lunedi", "martedi", "mercoledi", "giovedi", "venerdi", "sabato"];
const GIORNI_BREVI = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

// Parti di data/ora di un istante, viste nel fuso dato.
function parti(d: Date, fuso: string) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: fuso,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => Number(f.find((p) => p.type === t)!.value);
  return { y: g("year"), m: g("month"), d: g("day"), h: g("hour"), min: g("minute") };
}

// L'istante UTC che nel fuso corrisponde a data+ora locali.
// Giorno della settimana (es. "lunedi") di un istante, nel fuso dato.
export function giornoSettimana(d: Date, fuso: string) {
  const p = parti(d, fuso);
  return GIORNI[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()];
}

export function istanteLocale(y: number, m: number, d: number, h: number, min: number, fuso: string): Date {
  let t = Date.UTC(y, m - 1, d, h, min);
  for (let i = 0; i < 2; i++) {
    const p = parti(new Date(t), fuso);
    const diff = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) - Date.UTC(y, m - 1, d, h, min);
    t -= diff;
  }
  return new Date(t);
}

export const dataLocale = (d: Date, fuso: string) => {
  const p = parti(d, fuso);
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
};

export const etichetta = (d: Date, fuso: string) => {
  const p = parti(d, fuso);
  const wd = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
  return `${GIORNI_BREVI[wd]} ${String(p.d).padStart(2, "0")}/${String(p.m).padStart(2, "0")} ore ${String(p.h).padStart(2, "0")}:${String(p.min).padStart(2, "0")}`;
};

// Tutti gli appuntamenti (post e storie) tra "da" e "a".
export function slotTra(cfg: Config, da: Date, a: Date): Slot[] {
  const out: Slot[] = [];
  const inizio = parti(new Date(da.getTime() - 86400000), cfg.fuso);
  const giorniReel = new Set((cfg.reel?.giorniSettimana ?? []).map((g) => GIORNI.indexOf(norm(g))));
  const giorniPost = new Set(cfg.post.giorniSettimana.map((g) => GIORNI.indexOf(norm(g))));
  const [pY, pM, pD] = cfg.storie.dataPartenza.split("-").map(Number);
  const partenza = Date.UTC(pY, pM - 1, pD);
  const giorni = Math.ceil((a.getTime() - da.getTime()) / 86400000) + 2;

  for (let i = 0; i <= giorni; i++) {
    const giorno = new Date(Date.UTC(inizio.y, inizio.m - 1, inizio.d + i));
    const [y, m, d] = [giorno.getUTCFullYear(), giorno.getUTCMonth() + 1, giorno.getUTCDate()];
    const wd = giorno.getUTCDay();
    const aggiungi = (tipo: Slot["tipo"], ora: string) => {
      const [h, min] = ora.split(":").map(Number);
      const q = istanteLocale(y, m, d, h, min, cfg.fuso);
      if (q > da && q <= a) out.push({ tipo, quando: q, dataLocale: dataLocale(q, cfg.fuso) });
    };
    if (cfg.post.attivo && giorniPost.has(wd)) aggiungi("post", cfg.post.ora);
    if (cfg.reel?.attivo && giorniReel.has(wd)) aggiungi("reel", cfg.reel.ora);
    const diffGiorni = Math.round((giorno.getTime() - partenza) / 86400000);
    if (cfg.storie.attivo && diffGiorni >= 0 && diffGiorni % cfg.storie.ogniGiorni === 0) aggiungi("storia", cfg.storie.ora);
  }
  return out.sort((x, y) => x.quando.getTime() - y.quando.getTime());
}
