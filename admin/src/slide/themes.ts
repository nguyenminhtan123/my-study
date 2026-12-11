// How a wedding slideshow looks for each template: the card's own colours, fonts and art (read from
// my-wed/src/templates/tNN/styles.scss and my-wed/src/static), so the video matches the invitation the guests got.
// The art files are imported from the mini app folder next door; .vercelignore lets those folders through.
//
// frame: how each photo is shown
//   full  the photo fills the screen (a soft blurred copy behind it when its shape differs), for dark, glowing cards
//   soft  the photo on the card's paper with rounded corners and a thin inner line in the accent colour
//   arch  the photo seen through an arch cut in the paper (Mẫu 22, Mẫu 12)
//   print the photo printed with a white edge, laid a little askew on the paper (Mẫu 23)

import t03garland from "../../../my-wed/src/static/t03/garland.webp";
import t13shells from "../../../my-wed/src/static/t13/shells.webp";
import t15damask from "../../../my-wed/src/static/t15-damask.jpg";
import t16garland from "../../../my-wed/src/static/t16-garland.webp";
import t22bokeh from "../../../my-wed/src/static/t22-gold-bokeh.webp";
import t26paper from "../../../my-wed/src/static/t26/paper-cream.webp";
import t27paper from "../../../my-wed/src/static/t27/paper-ivory.webp";
import t28divider from "../../../my-wed/src/static/t28/divider.webp";
import t28lantern from "../../../my-wed/src/static/t28/lantern.webp";
import t29bloom from "../../../my-wed/src/static/t29/bloom.webp";
import t29divider from "../../../my-wed/src/static/t29/divider.webp";
import t29silk from "../../../my-wed/src/static/t29/silk.webp";
import t30divider from "../../../my-wed/src/static/t30/divider.webp";
import t30shells from "../../../my-wed/src/static/t30/shells.webp";
import t31paper from "../../../my-wed/src/static/t31/paper.webp";
import t31rose from "../../../my-wed/src/static/t31/rose.webp";
import t32heart from "../../../my-wed/src/static/t32/heart.webp";
import t32paper from "../../../my-wed/src/static/t32/paper.webp";
import t33corner from "../../../my-wed/src/static/t33/corner-tr.webp";
import t34bloom from "../../../my-wed/src/static/t34/bloom.webp";
import t34paper from "../../../my-wed/src/static/t34/paper.jpg";
import t35divider from "../../../my-wed/src/static/t35/divider.webp";
import t35heart from "../../../my-wed/src/static/t35/heart.webp";
import t35paper from "../../../my-wed/src/static/t35/paper.jpg";
import t36board from "../../../my-wed/src/static/t36/board.jpg";
import t36heart from "../../../my-wed/src/static/t36/heart.webp";
import t38divider from "../../../my-wed/src/static/t38/divider.webp";
import t38fly from "../../../my-wed/src/static/t38/fly-top.webp";
import t38paper from "../../../my-wed/src/static/t38/paper.jpg";

export type Frame = "full" | "soft" | "arch" | "print";

export interface SlideTheme {
  bg: string;
  /** a paper texture laid over bg, repeated */
  paper?: string;
  ink: string;
  muted: string;
  accent: string;
  /** font families (loaded by fonts.ts): the names, the script words (&, Cảm ơn), small text */
  title: string;
  script: string;
  body: string;
  titleWeight?: number;
  frame: Frame;
  /** art above the names on the opening and closing cards */
  top?: string;
  /** a thin divider under the names */
  divider?: string;
  /** art in the top-right corner of every slide (mirrored into the bottom-left) */
  corner?: string;
  /** art hanging at the side of the opening and closing cards (lanterns) */
  side?: string;
  /** the opening and closing cards on their own picture (damask, bokeh), with their own text colours */
  cardBg?: string;
  cardInk?: string;
  cardAccent?: string;
  /** print frame: a small piece of art pinned to the corner of each print */
  pin?: string;
}

const BODY = "Be Vietnam Pro";

export const THEMES: Record<string, SlideTheme> = {
  t01: { bg: "#fbf7f3", ink: "#4a2a2a", muted: "#85625f", accent: "#a82b34", title: "Cormorant Garamond", script: "Great Vibes", body: BODY, frame: "soft" },
  t03: { bg: "#f8f1e3", ink: "#3a1d17", muted: "#86655a", accent: "#8e1b22", title: "Playfair Display", script: "Great Vibes", body: BODY, frame: "soft", top: t03garland },
  t10: { bg: "#fbf9f5", ink: "#2b2a28", muted: "#85807a", accent: "#b0904f", title: "Cormorant Garamond", script: "Great Vibes", body: BODY, frame: "soft" },
  t11: { bg: "#f1e6da", ink: "#3a1118", muted: "#8a6a66", accent: "#7a1626", title: "Playfair Display", script: "Allura", body: BODY, frame: "soft" },
  t13: { bg: "#f2efe6", ink: "#1b2f5e", muted: "#6f7ea3", accent: "#1f3a73", title: "Playfair Display", script: "Allura", body: BODY, frame: "soft", top: t13shells },
  t14: { bg: "#fdf1f3", ink: "#3f3329", muted: "#85776a", accent: "#d9708f", title: "Cormorant Garamond", script: "Allura", body: BODY, frame: "arch" },
  t15: {
    bg: "#f8eedd", ink: "#5a1018", muted: "#8a5a4a", accent: "#a3172b", title: "Playfair Display", script: "Great Vibes", body: BODY, frame: "soft",
    cardBg: t15damask, cardInk: "#fbefd9", cardAccent: "#e6bf6a",
  },
  t16: { bg: "#f7f3fb", ink: "#3e3352", muted: "#8a7f9c", accent: "#7b5ea7", title: "Cormorant Garamond", script: "Great Vibes", body: BODY, frame: "soft", top: t16garland },
  t17: { bg: "#fff8f4", ink: "#4a3330", muted: "#937570", accent: "#c97a6d", title: "Cormorant Garamond", script: "Great Vibes", body: BODY, frame: "soft" },
  t19: { bg: "#1d1613", ink: "#f6e9da", muted: "#c2a995", accent: "#e8c27a", title: "Cormorant Garamond", script: "Great Vibes", body: BODY, frame: "full" },
  t20: { bg: "#fffaf3", ink: "#4b3a30", muted: "#94817a", accent: "#c97f86", title: "Playfair Display", script: "Dancing Script", body: BODY, frame: "soft" },
  t22: {
    bg: "#14100b", ink: "#f3e6cc", muted: "#b5a283", accent: "#d9b77a", title: "Playfair Display", script: "Great Vibes", body: BODY, frame: "full",
    cardBg: t22bokeh,
  },
  t25: { bg: "#f7f5f1", ink: "#5a3e36", muted: "#9a918c", accent: "#b07a7a", title: "Fahkwang", script: "Ephesis", body: "Quicksand", frame: "soft" },
  t26: { bg: "#f7f0e4", paper: t26paper, ink: "#4a1418", muted: "#8a6052", accent: "#9e1b24", title: "Cormorant Garamond", script: "Great Vibes", body: BODY, frame: "soft" },
  t27: { bg: "#faf7f0", paper: t27paper, ink: "#34402f", muted: "#7b8574", accent: "#6f8768", title: "Cormorant Garamond", script: "Ephesis", body: BODY, frame: "soft" },
  t28: {
    bg: "#f6ecd6", ink: "#6e2b2b", muted: "#8f6a55", accent: "#9a3b3b", title: "Cormorant Garamond", script: "Great Vibes", body: "Cormorant Garamond", frame: "soft",
    divider: t28divider, side: t28lantern,
  },
  t29: {
    bg: "#f8f2e8", paper: t29silk, ink: "#4a3f3c", muted: "#8a7b74", accent: "#c2566c", title: "Playfair Display", script: "Allura", body: "Playfair Display", frame: "soft",
    top: t29bloom, divider: t29divider,
  },
  t30: { bg: "#fbf4e6", ink: "#234a5a", muted: "#7d8b8f", accent: "#d9952b", title: "Lora", script: "Dancing Script", body: "Lora", frame: "soft", top: t30shells, divider: t30divider },
  t31: { bg: "#f9f6f0", paper: t31paper, ink: "#4a443d", muted: "#8f877c", accent: "#b08d57", title: "Cormorant Garamond", script: "Mea Culpa", body: "Cormorant Garamond", frame: "arch", top: t31rose },
  t32: { bg: "#fff5ef", paper: t32paper, ink: "#6b3f48", muted: "#a0787f", accent: "#d4607a", title: "Playfair Display", script: "Great Vibes", body: "Playfair Display", frame: "soft", top: t32heart },
  t33: { bg: "#fffdf9", ink: "#2f4637", muted: "#6c7a6f", accent: "#d0708c", title: "Cormorant Garamond", script: "Allura", body: "Cormorant Garamond", frame: "soft", corner: t33corner },
  t34: {
    bg: "#f9f4ea", paper: t34paper, ink: "#4b3428", muted: "#8a6f5f", accent: "#c4704e", title: "Fahkwang", script: "Fahkwang", body: BODY, titleWeight: 300, frame: "arch",
    pin: t34bloom,
  },
  t35: {
    bg: "#f7f3ec", paper: t35paper, ink: "#5c3a26", muted: "#8a6a58", accent: "#8e1430", title: "Playfair Display", script: "Great Vibes", body: "Lora", frame: "print",
    top: t35heart, divider: t35divider, pin: t35heart,
  },
  // the guestbook board: black ink on a white board, one red ink heart; photos pinned up like prints
  t36: {
    bg: "#fbfaf8", paper: t36board, ink: "#1d1d1f", muted: "#7d7a76", accent: "#c8322b", title: "Playfair Display", script: "Ephesis", body: "Be Vietnam Pro", frame: "print",
    top: t36heart, pin: t36heart,
  },
  // the hand-written letter: laid paper, rose-red ink, a gold butterfly pinned to each photo
  t38: {
    bg: "#f7eedc", paper: t38paper, ink: "#5a2e2a", muted: "#8a5f4c", accent: "#b23a48", title: "Lora", script: "Allura", body: "Lora", frame: "print",
    top: t38fly, divider: t38divider, pin: t38fly,
  },
};

export const themeOf = (templateId: string): SlideTheme => THEMES[templateId] ?? THEMES.t01;
