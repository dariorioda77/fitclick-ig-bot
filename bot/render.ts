import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import type { PostSpec, StoriaSpec } from "../remotion/tipi";

const RADICE = path.resolve(import.meta.dirname, "..");
let bundleUrl: Promise<string> | null = null;

const getBundle = () => {
  if (!bundleUrl) {
    bundleUrl = bundle({
      entryPoint: path.join(RADICE, "remotion", "index.ts"),
      publicDir: path.join(RADICE, "public"),
    });
  }
  return bundleUrl;
};

// Post -> JPEG 1080x1350 (Instagram accetta solo JPEG per le immagini).
export async function renderPost(spec: PostSpec, output: string) {
  const serveUrl = await getBundle();
  const inputProps = { spec };
  const composition = await selectComposition({ serveUrl, id: "Post", inputProps });
  await renderStill({ composition, serveUrl, output, inputProps, imageFormat: "jpeg", jpegQuality: 92 });
}

// Storia -> MP4 H.264 + AAC 1080x1920, 12 s.
export async function renderStoria(spec: StoriaSpec, output: string) {
  const serveUrl = await getBundle();
  const inputProps = { spec };
  const composition = await selectComposition({ serveUrl, id: "Storia", inputProps });
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    audioCodec: "aac",
    outputLocation: output,
    inputProps,
    crf: 20,
    pixelFormat: "yuv420p",
  });
}
