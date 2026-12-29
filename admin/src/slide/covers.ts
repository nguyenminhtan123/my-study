// The first page of the slideshow, one design per template: the cover of that invitation laid out for a wide screen,
// with its own backdrop, frame, art, ink and lettering (my-wed/src/templates/tNN, my-wed/src/static/tNN), so that
// guests who opened the card on their phones know it again on the stage. Drawn by opening.ts.
import silk from "./art/t03-silk.webp";
import garden from "./art/t14-garden.webp";
import lights from "./art/t19-lights.webp";
import lotus from "./art/t29-lotus.webp";
import lotusRing from "./art/t29-ring.webp";
import glade from "./art/t33-glade.webp";
import spray from "../../../my-wed/src/static/t03/spray.webp";
import shells13 from "../../../my-wed/src/static/t13/shells.webp";
import balloons from "../../../my-wed/src/static/t14/balloons.webp";
import damask from "../../../my-wed/src/static/t15-damask.jpg";
import wisteria from "../../../my-wed/src/static/t16-garland-spill.webp";
import sugarRoses from "../../../my-wed/src/static/t20-sugar-roses.webp";
import bokeh from "../../../my-wed/src/static/t22-gold-bokeh.webp";
import redPaper from "../../../my-wed/src/static/t26/paper-red.webp";
import sagePaper from "../../../my-wed/src/static/t27/paper-sage.webp";
import bougain from "../../../my-wed/src/static/t28/bougain.webp";
import lantern from "../../../my-wed/src/static/t28/lantern.webp";
import town from "../../../my-wed/src/static/t28/town.webp";
import washPort from "../../../my-wed/src/static/t28/wash-port.png";
import lotusPond from "../../../my-wed/src/static/t29/footer.webp";
import boat from "../../../my-wed/src/static/t30/boat.webp";
import gulls from "../../../my-wed/src/static/t30/gulls.webp";
import shells30 from "../../../my-wed/src/static/t30/shells.webp";
import shore from "../../../my-wed/src/static/t30/shore.webp";
import candles from "../../../my-wed/src/static/t31/candles.webp";
import doors from "../../../my-wed/src/static/t31/doors.webp";
import whiteFlowers from "../../../my-wed/src/static/t31/footer.webp";
import rose32 from "../../../my-wed/src/static/t32/corner.webp";
import petal from "../../../my-wed/src/static/t32/petal1.webp";
import roseHeart from "../../../my-wed/src/static/t32/heart.webp";
import butterfly from "../../../my-wed/src/static/t33/butterfly.webp";
import cornerBl from "../../../my-wed/src/static/t33/corner-bl.webp";
import cornerTr from "../../../my-wed/src/static/t33/corner-tr.webp";
import babys from "../../../my-wed/src/static/t34/babys.webp";
import cosmos34 from "../../../my-wed/src/static/t34/cosmos.webp";
import olive from "../../../my-wed/src/static/t34/olive.webp";
import bouquet35 from "../../../my-wed/src/static/t35/bouquet.webp";
import heart35 from "../../../my-wed/src/static/t35/heart.webp";
import hearts35 from "../../../my-wed/src/static/t35/hearts.webp";
import daisy from "../../../my-wed/src/static/t36/daisy.webp";
import bears from "../../../my-wed/src/static/t36/doodle-04.webp";
import noteDoodle from "../../../my-wed/src/static/t36/doodle-01.webp";
import ringsDoodle from "../../../my-wed/src/static/t36/doodle-07.webp";
import redHeart from "../../../my-wed/src/static/t36/heart.webp";
import wish1 from "../../../my-wed/src/static/t36/wish-01.webp";
import wish2 from "../../../my-wed/src/static/t36/wish-02.webp";
import wish3 from "../../../my-wed/src/static/t36/wish-03.webp";
import wish4 from "../../../my-wed/src/static/t36/wish-04.webp";
import wish5 from "../../../my-wed/src/static/t36/wish-05.webp";
import { SlideTheme, THEMES } from "./themes";

/** how the photo is shown */
export type Shape = "rect" | "notch" | "arch" | "scallop" | "circle" | "glass" | "print" | "stamp" | "wash" | "heart" | "doors" | "envelope" | "fade" | "full";

export interface Piece {
  src: string;
  /** its middle, as parts of the page's width and height; its width in design pixels (the page is 1920 wide) */
  x: number;
  y: number;
  w: number;
  /** degrees */
  turn?: number;
  flip?: boolean;
  /** in front of the photo */
  over?: boolean;
  /** hangs from its top and swings, or drifts about, by this much */
  swing?: number;
  drift?: number;
  alpha?: number;
  /** only on a wide screen: there is no room for it on an upright one */
  wide?: boolean;
}

export interface Cover {
  /** the page: a picture that fills it, or else a colour (with the template's paper grain); one side in another colour */
  back?: string;
  tile?: boolean;
  colour?: string;
  side?: { from: number; colour: string };
  /** a wash over the picture that lets the words be read: colour at the left, middle and right */
  veil?: [string, string, string];
  /** the colour blocks of the other pages are cut from the same picture, under this even wash */
  blocks?: string;
  photo: {
    shape: Shape;
    /** its middle as parts of the page; its height in design pixels; width over height */
    x: number;
    y: number;
    h: number;
    ar?: number;
    turn?: number;
    /** a line round it */
    line?: string;
    /** the mask of a wash, the leaves of the doors, the paper of the envelope */
    art?: string;
    paper?: string;
  };
  words: {
    x: number;
    y: number;
    /** how wide the names may get, as a part of the page */
    w: number;
    align?: "left" | "center";
    /** size of the names in design pixels, before they are made to fit */
    size?: number;
    ink: string;
    /** gold letters */
    gold?: boolean;
    amp: string;
    small: string;
    /** the names over each other with & between, "& bride" on the second line, or that line moved to the right */
    set?: "three" | "two" | "step";
    date?: "dots" | "lines" | "ribbon" | "pill" | "columns" | "big";
    dateFill?: string;
    /** a sign above the names */
    sign?: "hy" | "monogram";
  };
  art?: Piece[];
  /** a card behind the words */
  card?: { x: number; y: number; w: number; h: number; fill: string; line: string };
  /** a gold double line round the whole page */
  border?: string;
  /** a soft shade right behind the words */
  halo?: string;
  /** begins with closed doors, half of the double happiness on each, that slide apart */
  gate?: boolean;
  falling?: { kind: "petal" | "heart" | "spark"; colour?: string; src?: string };
}

export const COVERS: Record<string, Cover> = {
  // wine red, a cream envelope with a wax seal; the photo comes out of it
  t01: {
    colour: "#7d2030",
    photo: { shape: "envelope", x: 0.3, y: 0.5, h: 620, ar: 1.28, paper: "#ecd3c6" },
    words: { x: 0.74, y: 0.5, w: 0.4, ink: "#fff1e6", amp: "#f3b9a4", small: "#f6d5c6", date: "lines" },
    falling: { kind: "heart", colour: "#e58f92" },
  },
  // red silk and gold embroidery
  t03: {
    back: silk,
    veil: ["rgba(90,0,10,.05)", "rgba(90,0,10,.18)", "rgba(80,0,8,.4)"],
    blocks: "rgba(110,0,14,.2)",
    photo: { shape: "circle", x: 0.31, y: 0.47, h: 760, line: "gold" },
    words: { x: 0.73, y: 0.47, w: 0.38, ink: "#fff4dc", gold: true, amp: "#f1cf7e", small: "#f6d98f", sign: "hy", date: "dots" },
    art: [
      { src: spray, x: 0.0885, y: 0.857, w: 340, over: true },
      { src: spray, x: 0.9115, y: 0.857, w: 340, flip: true, over: true },
    ],
  },
  // two rings: the photo in a gold ring
  t10: {
    colour: "#fbf9f5",
    photo: { shape: "circle", x: 0.31, y: 0.5, h: 860, line: "gold" },
    words: { x: 0.75, y: 0.5, w: 0.4, ink: "#2b2a28", amp: "#c39a48", small: "#a5803a", date: "dots" },
    falling: { kind: "spark", colour: "#d9b45f" },
  },
  // half wine velvet, half cream; the photo a postage stamp between them
  t11: {
    colour: "#f1e6da",
    side: { from: 0.5, colour: "#74152a" },
    photo: { shape: "stamp", x: 0.27, y: 0.5, h: 860, ar: 0.8, turn: -3 },
    words: { x: 0.755, y: 0.5, w: 0.38, ink: "#fbeee2", amp: "#e8c9a8", small: "#e8c9a8", date: "lines" },
    falling: { kind: "petal", colour: "#b32a43" },
  },
  // blue ink on sand paper, a print from the beach
  t13: {
    colour: "#f6e6c6",
    photo: { shape: "print", x: 0.67, y: 0.5, h: 880, turn: 2.5 },
    words: { x: 0.25, y: 0.5, w: 0.38, ink: "#1b2f5e", amp: "#1f3a73", small: "#1f3a73", sign: "monogram", date: "dots" },
    art: [{ src: shells13, x: 0.86, y: 0.17, w: 330, over: true, turn: 8 }],
  },
  // the garden gate with balloons, the names on the pink board
  t14: {
    back: garden,
    veil: ["rgba(255,236,222,.12)", "rgba(255,236,222,.12)", "rgba(255,236,222,.12)"],
    photo: { shape: "arch", x: 0.27, y: 0.52, h: 900, line: "#ffffff" },
    card: { x: 0.7, y: 0.6, w: 800, h: 600, fill: "rgba(255,247,246,.95)", line: "#f0a9bb" },
    words: { x: 0.7, y: 0.6, w: 0.35, size: 128, ink: "#4a342c", amp: "#e0627f", small: "#d9607c", date: "dots" },
    art: [{ src: balloons, x: 0.885, y: 0.24, w: 330, drift: 12 }, { src: balloons, x: 0.51, y: 0.2, w: 230, drift: -9, flip: true }],
    falling: { kind: "petal", colour: "#f6b5bf" },
  },
  // red brocade with a gold seal
  t15: {
    back: damask,
    veil: ["rgba(110,6,20,.25)", "rgba(110,6,20,.45)", "rgba(96,4,16,.62)"],
    blocks: "rgba(110,6,20,.4)",
    photo: { shape: "rect", x: 0.29, y: 0.5, h: 860, ar: 0.8, line: "gold" },
    words: { x: 0.73, y: 0.5, w: 0.42, ink: "#fff4dc", gold: true, amp: "#f1cf7e", small: "#f1cf7e", sign: "hy", date: "lines" },
    border: "gold",
  },
  // wisteria hanging over a white aisle
  t16: {
    colour: "#fdf0e6",
    photo: { shape: "fade", x: 0.72, y: 0.5, h: 1080, ar: 1.0 },
    words: { x: 0.27, y: 0.57, w: 0.44, size: 190, ink: "#7b4f9c", amp: "#a673b8", small: "#8a5fa3", date: "dots" },
    art: [
      { src: wisteria, x: 0.17, y: 0.1, w: 900, over: true, swing: 0.6 },
      { src: wisteria, x: 0.52, y: 0.07, w: 900, over: true, flip: true, swing: -0.5 },
      { src: wisteria, x: 0.87, y: 0.1, w: 900, over: true, swing: 0.6 },
    ],
    falling: { kind: "petal", colour: "#c7a0dd" },
  },
  // the bride's bouquet: the photo melts into cream, the date on a ribbon
  t17: {
    colour: "#fff5ec",
    photo: { shape: "fade", x: 0.3, y: 0.5, h: 1080, ar: 1.05 },
    words: { x: 0.75, y: 0.5, w: 0.4, ink: "#4a3330", amp: "#d9705c", small: "#cf6b58", date: "ribbon", dateFill: "#dd7d6c" },
    falling: { kind: "petal", colour: "#f3a68c" },
  },
  // a long table under strings of lights
  t19: {
    back: lights,
    veil: ["rgba(40,20,8,.62)", "rgba(40,20,8,.4)", "rgba(40,20,8,.12)"],
    blocks: "rgba(44,22,8,.5)",
    halo: "rgba(40,18,6,.5)",
    photo: { shape: "rect", x: 0.72, y: 0.52, h: 830, ar: 0.8, line: "#e8c27a" },
    words: { x: 0.27, y: 0.52, w: 0.42, ink: "#fbeedd", amp: "#e8c27a", small: "#f0cd86", date: "dots" },
    falling: { kind: "spark", colour: "#ffd48a" },
  },
  // the cake table: a scalloped arch and sugar roses
  t20: {
    colour: "#fff3ea",
    photo: { shape: "scallop", x: 0.7, y: 0.5, h: 900, ar: 0.76 },
    words: { x: 0.27, y: 0.5, w: 0.4, ink: "#4b3a30", amp: "#dd7f86", small: "#dc7b80", date: "pill", dateFill: "#d4e8d6" },
    art: [{ src: sugarRoses, x: 0.535, y: 0.86, w: 360, over: true }, { src: sugarRoses, x: 0.86, y: 0.9, w: 250, over: true, flip: true }],
    falling: { kind: "petal", colour: "#f7b9b6" },
  },
  // champagne: gold lights out of focus, gold capitals
  t22: {
    back: bokeh,
    veil: ["rgba(24,14,4,.2)", "rgba(24,14,4,.45)", "rgba(24,14,4,.55)"],
    blocks: "rgba(24,14,4,.42)",
    photo: { shape: "circle", x: 0.275, y: 0.5, h: 760, line: "gold" },
    words: { x: 0.735, y: 0.5, w: 0.38, ink: "#fff4dc", gold: true, amp: "#f0d9a8", small: "#f0d9a8", date: "lines" },
    border: "gold",
    falling: { kind: "spark", colour: "#ffe2a0" },
  },
  // the couple's portrait is the whole cover
  t25: {
    colour: "#ecd9ca",
    photo: { shape: "full", x: 0.5, y: 0.5, h: 1080 },
    words: { x: 0.5, y: 0.765, w: 0.6, size: 100, ink: "#fff7ef", amp: "#ffd9c4", small: "#ffe9da", set: "two", date: "dots" },
  },
  // red doors with gold lines and the gold double happiness
  t26: {
    back: redPaper,
    tile: true,
    blocks: "rgba(120,0,10,.05)",
    photo: { shape: "notch", x: 0.7, y: 0.5, h: 840, ar: 0.82, line: "gold" },
    words: { x: 0.28, y: 0.5, w: 0.4, size: 150, ink: "#f1d999", gold: true, amp: "#f1d999", small: "#f1d999", sign: "hy", date: "lines" },
    gate: true,
    border: "gold",
  },
  // prints in a sage envelope
  t27: {
    colour: "#fbf3e0",
    photo: { shape: "envelope", x: 0.3, y: 0.52, h: 640, ar: 1.2, paper: "#7e9a72", art: sagePaper },
    words: { x: 0.74, y: 0.5, w: 0.4, ink: "#34402f", amp: "#c09a4e", small: "#5d7a4e", date: "dots" },
  },
  // watercolour: lanterns, bougainvillea, the old town
  t28: {
    colour: "#f9e8c4",
    photo: { shape: "wash", x: 0.33, y: 0.5, h: 960, ar: 0.7, art: washPort },
    words: { x: 0.72, y: 0.47, w: 0.4, ink: "#8c2f2b", amp: "#c08a35", small: "#a8443a", date: "dots" },
    art: [
      { src: town, x: 0.75, y: 0.9, w: 900, alpha: 0.55 },
      { src: lantern, x: 0.07, y: 0.17, w: 340, swing: 2.4, over: true },
      { src: lantern, x: 0.17, y: 0.05, w: 250, swing: -2, over: true },
      { src: lantern, x: 0.95, y: 0.1, w: 300, swing: 2.2, over: true },
      { src: bougain, x: 0.485, y: 0.82, w: 420, over: true, flip: true },
    ],
  },
  // silk painting: a lotus pond, the photo in the ring of brushed ink
  t29: {
    colour: "#fcedda",
    photo: { shape: "circle", x: 0.69, y: 0.47, h: 730 },
    words: { x: 0.285, y: 0.38, w: 0.34, size: 136, ink: "#c43f5c", amp: "#c9a35b", small: "#b8505f", date: "dots" },
    art: [
      { src: lotusPond, x: 0.7, y: 0.73, w: 1160, alpha: 0.9, wide: true },
      { src: lotusRing, x: 0.712, y: 0.488, w: 1000, over: true },
      { src: lotus, x: 0.1406, y: 0.8037, w: 540, over: true, wide: true },
    ],
  },
  // an oil painting of the sea at sunrise
  t30: {
    back: shore,
    veil: ["rgba(255,244,214,.5)", "rgba(255,240,205,.25)", "rgba(255,240,205,0)"],
    blocks: "rgba(255,242,208,.45)",
    halo: "rgba(255,240,200,.6)",
    photo: { shape: "print", x: 0.7, y: 0.5, h: 850, turn: 3 },
    words: { x: 0.27, y: 0.46, w: 0.42, size: 170, ink: "#7a3513", amp: "#c9601f", small: "#8a4318", date: "dots" },
    art: [
      { src: gulls, x: 0.47, y: 0.13, w: 210, drift: 16 },
      { src: boat, x: 0.08, y: 0.72, w: 230, drift: 6, wide: true },
      { src: shells30, x: 0.87, y: 0.9, w: 330, over: true },
    ],
  },
  // white marble doors that open on the couple
  t31: {
    colour: "#fdf4e4",
    photo: { shape: "doors", x: 0.285, y: 0.5, h: 960, ar: 0.6, art: doors },
    words: { x: 0.75, y: 0.48, w: 0.36, size: 140, ink: "#4a3f33", amp: "#bd924c", small: "#b08542", date: "lines" },
    art: [
      { src: whiteFlowers, x: 0.285, y: 0.91, w: 820, over: true },
      { src: candles, x: 0.065, y: 0.72, w: 230, over: true },
    ],
  },
  // a heart of roses
  t32: {
    colour: "#ffeadf",
    photo: { shape: "heart", x: 0.275, y: 0.5, h: 720 },
    words: { x: 0.745, y: 0.5, w: 0.36, size: 140, ink: "#6b2f3c", amp: "#e0607a", small: "#d8566f", date: "columns" },
    art: [
      { src: roseHeart, x: 0.275, y: 0.5, w: 980, over: true },
      { src: rose32, x: 0.94, y: 0.12, w: 330, turn: 150 },
      { src: rose32, x: 0.95, y: 0.92, w: 300, turn: -70 },
    ],
    falling: { kind: "petal", src: petal },
  },
  // the meadow in the sun: the photo under glass, white handwriting
  t33: {
    back: glade,
    blocks: "rgba(104,96,30,.45)",
    halo: "rgba(84,78,20,.62)",
    photo: { shape: "glass", x: 0.29, y: 0.5, h: 860, ar: 0.78 },
    words: { x: 0.735, y: 0.47, w: 0.42, size: 178, ink: "#ffffff", amp: "#ffffff", small: "#fff6dc", set: "step", date: "lines" },
    art: [
      { src: cornerTr, x: 0.89, y: 0.17, w: 420 },
      { src: cornerBl, x: 0.075, y: 0.83, w: 470, over: true },
      { src: butterfly, x: 0.462, y: 0.8, w: 130, over: true, drift: 26 },
    ],
  },
  // pressed flowers on cotton paper, the date set large over the photo
  t34: {
    colour: "#faeeda",
    photo: { shape: "arch", x: 0.3, y: 0.47, h: 900 },
    words: { x: 0.73, y: 0.5, w: 0.4, size: 132, ink: "#4b3428", amp: "#c9653d", small: "#b8603c", date: "big", dateFill: "#fffaf0" },
    art: [
      { src: olive, x: 0.115, y: 0.75, w: 230, turn: -14, over: true },
      { src: cosmos34, x: 0.5, y: 0.8, w: 320, over: true },
      { src: babys, x: 0.93, y: 0.2, w: 240, turn: 18 },
    ],
  },
  // crumpled paper, a wine-red heart
  t35: {
    colour: "#fbeeda",
    photo: { shape: "print", x: 0.68, y: 0.51, h: 870, turn: -3 },
    words: { x: 0.25, y: 0.53, w: 0.4, ink: "#8e1430", amp: "#8a5a34", small: "#8e1430", date: "dots" },
    art: [
      { src: hearts35, x: 0.25, y: 0.14, w: 520, drift: 6 },
      { src: heart35, x: 0.86, y: 0.17, w: 190, turn: 12, over: true },
      { src: bouquet35, x: 0.89, y: 0.8, w: 400, over: true },
    ],
  },
  // the guestbook board, signed all over
  t36: {
    colour: "#fbf0dd",
    photo: { shape: "print", x: 0.5, y: 0.32, h: 590, turn: -1.5 },
    words: { x: 0.5, y: 0.785, w: 0.5, size: 90, ink: "#1d1d1f", amp: "#c8322b", small: "#c8322b", set: "two", date: "dots" },
    art: [
      { src: wish1, x: 0.14, y: 0.16, w: 400, turn: -5 },
      { src: wish2, x: 0.86, y: 0.15, w: 380, turn: 4 },
      { src: wish3, x: 0.15, y: 0.47, w: 340, turn: 3, wide: true },
      { src: wish4, x: 0.86, y: 0.45, w: 360, turn: -4, wide: true },
      { src: wish5, x: 0.86, y: 0.72, w: 330, turn: 3, wide: true },
      { src: redHeart, x: 0.7, y: 0.14, w: 170, turn: 8, over: true },
      { src: bears, x: 0.13, y: 0.74, w: 250, wide: true },
      { src: noteDoodle, x: 0.27, y: 0.3, w: 80, wide: true },
      { src: ringsDoodle, x: 0.725, y: 0.6, w: 150, wide: true },
      { src: daisy, x: 0.275, y: 0.72, w: 170, turn: -16, over: true, wide: true },
    ],
  },
};

/** the design that goes with a look */
export const coverOf = (theme: SlideTheme): Cover => COVERS[Object.keys(THEMES).find((id) => THEMES[id] === theme) ?? "t01"];
