// I Reel pronti stanno in reel/<cartella>/ con dentro:
//   video.mp4       il video rimontato (verticale 9:16)
//   copertina.jpg   la copertina (da Canva)
//   reel.json       { "titolo": "...", "didascalia": "..." }
// Il bot li pubblica a rotazione, in ordine di nome cartella (es. 001-..., 002-...).
import fs from "node:fs";
import path from "node:path";
import { RADICE } from "./stato";

export type ReelPronto = { cartella: string; titolo: string; didascalia: string; video: string; copertina: string };

export function elencaReel(): ReelPronto[] {
  const base = path.join(RADICE, "reel");
  if (!fs.existsSync(base)) return [];
  return fs
    .readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
    .flatMap((nome) => {
      const dir = path.join(base, nome);
      const info = path.join(dir, "reel.json");
      if (!fs.existsSync(info) || !fs.existsSync(path.join(dir, "video.mp4")) || !fs.existsSync(path.join(dir, "copertina.jpg"))) return [];
      const j = JSON.parse(fs.readFileSync(info, "utf8"));
      return [{ cartella: `reel/${nome}`, titolo: j.titolo, didascalia: j.didascalia, video: `reel/${nome}/video.mp4`, copertina: `reel/${nome}/copertina.jpg` }];
    });
}
