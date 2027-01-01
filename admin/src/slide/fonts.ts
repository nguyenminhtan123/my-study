// The templates' fonts, with their Vietnamese letters, for drawing the slideshow on a canvas. This module is only
// loaded with the slideshow page, so the rest of the admin stays light. A canvas draws with whatever font is
// ready, so ready() waits until every face the theme uses has really loaded.
import "@fontsource/playfair-display/latin-400.css";
import "@fontsource/playfair-display/vietnamese-400.css";
import "@fontsource/playfair-display/latin-700.css";
import "@fontsource/playfair-display/vietnamese-700.css";
import "@fontsource/playfair-display/latin-400-italic.css";
import "@fontsource/playfair-display/vietnamese-400-italic.css";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/vietnamese-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/vietnamese-500.css";
import "@fontsource/great-vibes/latin-400.css";
import "@fontsource/great-vibes/vietnamese-400.css";
import "@fontsource/allura/latin-400.css";
import "@fontsource/allura/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/latin-300.css";
import "@fontsource/be-vietnam-pro/vietnamese-300.css";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/latin-500.css";
import "@fontsource/be-vietnam-pro/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/latin-700.css";
import "@fontsource/fahkwang/latin-300.css";
import "@fontsource/fahkwang/vietnamese-300.css";
import "@fontsource/fahkwang/latin-400.css";
import "@fontsource/fahkwang/vietnamese-400.css";
import "@fontsource/ephesis/latin-400.css";
import "@fontsource/ephesis/vietnamese-400.css";
import "@fontsource/quicksand/latin-400.css";
import "@fontsource/quicksand/vietnamese-400.css";
import "@fontsource/quicksand/latin-500.css";
import "@fontsource/quicksand/vietnamese-500.css";
import "@fontsource/lora/latin-400.css";
import "@fontsource/lora/vietnamese-400.css";
import "@fontsource/dancing-script/latin-400.css";
import "@fontsource/dancing-script/vietnamese-400.css";
import "@fontsource/mea-culpa/latin-400.css";
import "@fontsource/mea-culpa/vietnamese-400.css";

import { SlideTheme } from "./themes";

/** Resolves once the theme's fonts (Latin and Vietnamese letters) can be drawn. */
export const fontsReady = async (t: SlideTheme) => {
  const sample = "Aa Ăâ Đđ Ơơ Ưư ẫ ộ ử";
  const faces = [
    `${t.titleWeight ?? 400} 40px "${t.title}"`,
    `${t.titleWeight ?? 500} 40px "${t.title}"`,
    `400 40px "${t.script}"`,
    // the first page: the seal, the large date (opening.ts)
    `400 40px "Great Vibes"`,
    `400 40px "Playfair Display"`,
    `700 40px "Be Vietnam Pro"`,
    `300 40px "${t.body}"`,
    `400 40px "${t.body}"`,
    `500 40px "${t.body}"`,
  ];
  await Promise.all(faces.map((f) => document.fonts.load(f, sample).catch(() => [])));
  await document.fonts.ready;
};
