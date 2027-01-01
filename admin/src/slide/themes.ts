// How a wedding slideshow looks for each template: the card's own colours, fonts and art (read from
// my-wed/src/templates/tNN/styles.scss and my-wed/src/static), so the video matches the invitation the guests got.
// The art files are imported from the mini app folder next door; .vercelignore lets those folders through.
//
// frame: how a photo laid on the paper is shown (photos that run off the edge have none)
//   plain a plain photo
//   arch  under an arch
//   print printed with a white edge, a little askew

import t03garland from "../../../my-wed/src/static/t03/garland.webp";
import t13shells from "../../../my-wed/src/static/t13/shells.webp";
import t16garland from "../../../my-wed/src/static/t16-garland-spill.webp";
import t26paper from "../../../my-wed/src/static/t26/paper-cream.webp";
import t27paper from "../../../my-wed/src/static/t27/paper-ivory.webp";
import t28lantern from "../../../my-wed/src/static/t28/lantern.webp";
import t29bloom from "../../../my-wed/src/static/t29/bloom.webp";
import t29silk from "../../../my-wed/src/static/t29/silk.webp";
import t30shells from "../../../my-wed/src/static/t30/shells.webp";
import t31paper from "../../../my-wed/src/static/t31/paper.webp";
import t31rose from "../../../my-wed/src/static/t31/rose.webp";
import t32heart from "../../../my-wed/src/static/t32/heart.webp";
import t32paper from "../../../my-wed/src/static/t32/paper.webp";
import t33corner from "../../../my-wed/src/static/t33/corner-tr.webp";
import t34bloom from "../../../my-wed/src/static/t34/bloom.webp";
import t34paper from "../../../my-wed/src/static/t34/paper.jpg";
import t35heart from "../../../my-wed/src/static/t35/heart.webp";
import t35paper from "../../../my-wed/src/static/t35/paper.jpg";
import t36board from "../../../my-wed/src/static/t36/board.jpg";
import t36heart from "../../../my-wed/src/static/t36/heart.webp";

export type Frame = "plain" | "arch" | "print";

export interface SlideTheme {
  bg: string;
  /** a paper texture laid over bg, repeated */
  paper?: string;
  ink: string;
  muted: string;
  accent: string;
  /** font families (loaded by fonts.ts): the names, as on the cover of the card, the script words (&, Cảm ơn), small text */
  title: string;
  script: string;
  body: string;
  titleWeight?: number;
  /** the card writes the names in wide-set capitals */
  titleCaps?: boolean;
  frame: Frame;
  /** the card's own strong colour, for the closing page and the colour blocks, and the words on it */
  panel: string;
  panelInk: string;
  panelAccent: string;
  /** a small piece of art above the date */
  top?: string;
  /** flowers for the corner of a page, drawn for the upper right */
  corner?: string;
  /** art hanging from the top of the date page (lanterns) */
  side?: string;
  /** print frame: a small piece of art pinned to the corner of each print */
  pin?: string;
}

const BODY = "Be Vietnam Pro";

export const THEMES: Record<string, SlideTheme> = {
  t01: { bg: "#fbf7f3", panel: "#7d2030", panelInk: "#fff1e6", panelAccent: "#f3b9a4", ink: "#4a2a2a", muted: "#85625f", accent: "#a82b34", title: "Playfair Display", titleWeight: 700, script: "Great Vibes", body: BODY, frame: "plain" },
  t03: { bg: "#f8f1e3", panel: "#9c1f27", panelInk: "#fff4dc", panelAccent: "#f1cf7e", ink: "#3a1d17", muted: "#86655a", accent: "#8e1b22", title: "Playfair Display", script: "Great Vibes", body: BODY, frame: "plain", top: t03garland },
  t10: { bg: "#fbf9f5", panel: "#b98d3e", panelInk: "#fffaf0", panelAccent: "#fff0c2", ink: "#2b2a28", muted: "#85807a", accent: "#b0904f", title: "Cormorant Garamond", script: "Great Vibes", body: BODY, frame: "plain" },
  t11: { bg: "#f1e6da", panel: "#74152a", panelInk: "#fbeee2", panelAccent: "#e8c9a8", ink: "#3a1118", muted: "#8a6a66", accent: "#7a1626", title: "Playfair Display", script: "Allura", body: BODY, frame: "plain" },
  t13: { bg: "#fdf1da", panel: "#ecdcb8", panelInk: "#1b2f5e", panelAccent: "#1f3a73", ink: "#1b2f5e", muted: "#8a5f45", accent: "#dd7748", title: "Playfair Display", script: "Allura", body: BODY, frame: "plain", top: t13shells },
  t14: { bg: "#fdf1f3", panel: "#e8798c", panelInk: "#fff7f2", panelAccent: "#ffe6c0", ink: "#3f3329", muted: "#85776a", accent: "#d9708f", title: "Cormorant Garamond", script: "Allura", body: BODY, frame: "arch" },
  t15: {
    bg: "#f8eedd", panel: "#ad1a2c", panelInk: "#fdeed6", panelAccent: "#f0c668", ink: "#5a1018", muted: "#8a5a4a", accent: "#a3172b", title: "Playfair Display", script: "Great Vibes", body: BODY, frame: "plain",
  },
  t16: { bg: "#fff3e8", panel: "#f4dfe4", panelInk: "#7b4f9c", panelAccent: "#a673b8", ink: "#7a2f3c", muted: "#96604f", accent: "#df6b74", title: "Great Vibes", titleWeight: 400, script: "Great Vibes", body: BODY, frame: "plain", top: t16garland },
  t17: { bg: "#fff8f4", panel: "#dd7d6c", panelInk: "#fff8f0", panelAccent: "#ffe6c4", ink: "#4a3330", muted: "#937570", accent: "#c97a6d", title: "Cormorant Garamond", script: "Great Vibes", body: BODY, frame: "plain" },
  t19: { bg: "#fdeed6", panel: "#4a2a16", panelInk: "#fbeedd", panelAccent: "#e8c27a", ink: "#5c2415", muted: "#95603f", accent: "#d08a35", title: "Cormorant Garamond", script: "Great Vibes", body: BODY, frame: "plain" },
  t20: { bg: "#fffaf3", panel: "#e48a88", panelInk: "#fff8f0", panelAccent: "#ffe9c8", ink: "#4b3a30", muted: "#94817a", accent: "#c97f86", title: "Playfair Display", script: "Dancing Script", body: BODY, frame: "plain" },
  t22: {
    bg: "#fdf0d6", panel: "#a9691c", panelInk: "#fff4dc", panelAccent: "#ffe09a", ink: "#5a3510", muted: "#94703f", accent: "#c8892c", title: "Playfair Display", titleCaps: true, script: "Great Vibes", body: BODY, frame: "plain",
  },
  t25: { bg: "#f7f5f1", panel: "#a5644f", panelInk: "#fff7ef", panelAccent: "#ffd9c4", ink: "#5a3e36", muted: "#9a918c", accent: "#b07a7a", title: "Mea Culpa", titleWeight: 400, script: "Ephesis", body: "Quicksand", frame: "plain" },
  t26: { bg: "#f7f0e4", panel: "#a01721", panelInk: "#f6e2a8", panelAccent: "#f1d999", paper: t26paper, ink: "#4a1418", muted: "#8a6052", accent: "#9e1b24", title: "Great Vibes", titleWeight: 400, script: "Great Vibes", body: BODY, frame: "plain" },
  t27: { bg: "#faf7f0", panel: "#7e9a72", panelInk: "#fffdf4", panelAccent: "#f6e6b4", paper: t27paper, ink: "#5b3a1a", muted: "#8f6a3f", accent: "#e08c36", title: "Cormorant Garamond", script: "Ephesis", body: BODY, frame: "plain" },
  t28: {
    bg: "#f6ecd6", panel: "#b7322a", panelInk: "#fdf0d4", panelAccent: "#f6c665", ink: "#6e2b2b", muted: "#8f6a55", accent: "#9a3b3b", title: "Cormorant Garamond", script: "Great Vibes", body: "Cormorant Garamond", frame: "plain", side: t28lantern,
  },
  t29: {
    bg: "#f8f2e8", panel: "#e5626a", panelInk: "#fff5ee", panelAccent: "#ffe2b0", paper: t29silk, ink: "#4a3f3c", muted: "#8a7b74", accent: "#c2566c", title: "Playfair Display", script: "Allura", body: "Playfair Display", frame: "plain",
    top: t29bloom,
  },
  t30: { bg: "#fbf4e6", panel: "#f3c878", panelInk: "#7a3513", panelAccent: "#b9521a", ink: "#6a3516", muted: "#96694a", accent: "#d9952b", title: "Dancing Script", titleWeight: 400, script: "Dancing Script", body: "Lora", frame: "plain", top: t30shells },
  t31: { bg: "#f9f6f0", panel: "#bf9a58", panelInk: "#fffcf4", panelAccent: "#fff3cf", paper: t31paper, ink: "#4a443d", muted: "#8f877c", accent: "#b08d57", title: "Cormorant Garamond", script: "Mea Culpa", body: "Cormorant Garamond", frame: "arch", top: t31rose },
  t32: { bg: "#fff5ef", panel: "#e0708a", panelInk: "#fff5f0", panelAccent: "#ffe6c4", paper: t32paper, ink: "#6b3f48", muted: "#a0787f", accent: "#d4607a", title: "Playfair Display", script: "Great Vibes", body: "Playfair Display", frame: "plain", top: t32heart },
  t33: { bg: "#fff5e2", panel: "#7a8a4a", panelInk: "#ffffff", panelAccent: "#fff0bf", ink: "#b8324c", muted: "#8a4f3c", accent: "#e0567a", title: "Allura", titleWeight: 400, script: "Allura", body: "Cormorant Garamond", frame: "plain", corner: t33corner },
  t34: {
    bg: "#f9f4ea", panel: "#cb7049", panelInk: "#fff6ea", panelAccent: "#ffe0a8", paper: t34paper, ink: "#4b3428", muted: "#8a6f5f", accent: "#c4704e", title: "Fahkwang", script: "Fahkwang", body: BODY, titleWeight: 300, frame: "arch",
    pin: t34bloom,
  },
  t35: {
    bg: "#f7f3ec", panel: "#9c1a34", panelInk: "#fdeedc", panelAccent: "#f2c088", paper: t35paper, ink: "#5c3a26", muted: "#8a6a58", accent: "#8e1430", title: "Playfair Display", script: "Great Vibes", body: "Lora", frame: "print",
    top: t35heart, pin: t35heart,
  },
  // the guestbook board: black ink on a white board, one red ink heart; photos pinned up like prints
  t36: {
    bg: "#fbfaf8", panel: "#d0382f", panelInk: "#fff6ea", panelAccent: "#ffd98e", paper: t36board, ink: "#1d1d1f", muted: "#7d7a76", accent: "#c8322b", title: "Playfair Display", titleCaps: true, script: "Ephesis", body: "Be Vietnam Pro", frame: "print",
    top: t36heart, pin: t36heart,
  },
};

export const themeOf = (templateId: string): SlideTheme => THEMES[templateId] ?? THEMES.t01;
