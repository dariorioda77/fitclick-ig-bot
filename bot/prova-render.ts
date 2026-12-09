// Prova di render (nessuna email, nessuna pubblicazione): crea in out/ un post e una storia di prova.
import fs from "node:fs";
import { renderPost, renderStoria } from "./render";
import { contenutoFinto } from "./finto";
import type { PostSpec, StoriaSpec } from "../remotion/tipi";

fs.mkdirSync("out", { recursive: true });
await renderPost(contenutoFinto("post", "checklist", "griglia", "sale").spec as PostSpec, "out/prova-post.jpg");
await renderStoria(contenutoFinto("storia", "primadopo", "diagonale", "tendina").spec as StoriaSpec, "out/prova-storia.mp4");
console.log("Render di prova completato");
