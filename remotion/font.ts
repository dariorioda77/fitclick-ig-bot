import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const ANTON = "Anton";
export const BARLOW = "Barlow Condensed";

let caricati: Promise<unknown> | null = null;

export const caricaFont = () => {
  if (!caricati) {
    caricati = Promise.all([
      loadFont({ family: ANTON, url: staticFile("fonts/Anton-Regular.ttf"), weight: "400" }),
      loadFont({ family: BARLOW, url: staticFile("fonts/BarlowCondensed-Medium.ttf"), weight: "500" }),
      loadFont({ family: BARLOW, url: staticFile("fonts/BarlowCondensed-SemiBold.ttf"), weight: "600" }),
      loadFont({ family: BARLOW, url: staticFile("fonts/BarlowCondensed-Bold.ttf"), weight: "700" }),
    ]);
  }
  return caricati;
};
