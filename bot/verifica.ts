// Controllo dei collegamenti: NON pubblica nulla su Instagram.
import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { avvisoGenerico, emailConfigurata } from "./email";
import { instagramConfigurato, verificaAccount } from "./instagram";

const cfg = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "config.json"), "utf8"));
const esiti: string[] = [];

try {
  const r = await new Anthropic().messages.create({
    model: cfg.modello,
    max_tokens: 1024,
    output_config: { effort: "low" },
    messages: [{ role: "user", content: "Rispondi solo: ok" }],
  });
  esiti.push(`Claude: OK (${r.model})`);
} catch (e) {
  esiti.push(`Claude: ERRORE – ${(e as Error).message}`);
}

if (instagramConfigurato()) {
  try {
    const a = await verificaAccount(cfg.graphApiVersione);
    esiti.push(`Instagram: OK – account @${a.username} (id ${a.id})`);
  } catch (e) {
    esiti.push(`Instagram: ERRORE – ${(e as Error).message}`);
  }
} else esiti.push("Instagram: IG_ACCESS_TOKEN mancante");

esiti.push(`Email: ${emailConfigurata() ? "configurata (ti è appena arrivata questa email)" : "GMAIL_USER / GMAIL_APP_PASSWORD mancanti"}`);
esiti.push(`Pubblicazione vera: ${cfg.pubblicazioneAttiva ? "ACCESA" : "spenta (modalità prova)"}`);
console.log(esiti.join("\n"));
await avvisoGenerico("verifica collegamenti", esiti.join("\n"));
if (esiti.some((e) => e.includes("ERRORE") || e.includes("mancanti"))) process.exit(1);
