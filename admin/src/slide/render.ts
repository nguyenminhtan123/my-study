// The wedding slideshow, drawn frame by frame on a canvas. The same drawing serves the live preview and the export
// (export.ts), so what is previewed is what is saved.
//
// It is laid out like the pages of a printed wedding album: photos that run off the edge take turns with pages of two
// or three photos of uneven size, against a block of the template's own bright colour; few words, set large. Each
// photo is uncovered from one side while it settles back into place, each page slides over the one before.
//
//   open   names and date on the colour, beside (above, on an upright screen) the first photo
//   duo    a large and a small photo on paper, the small one over the edge of the colour block; or one photo
//   trio   three photos edge to edge
//   solo   one photo of the screen's own shape all over it
//   close  "Cảm ơn", mirrored from the opening
//
// It plays behind a party: guests look up now and then for hours, and the couple may bring two hundred photos or
// four. So on a screen (`loop`) the opening is shown once and then photos go round without end, in new company each
// round; a video holds every photo, goes round again if there are few, and ends with the thanks. Only the photos of
// the pages at hand are kept in memory (`want`).
import { Frame, SlideTheme } from "./themes";

export interface SlideText {
  /** small line above the names, e.g. "Lễ thành hôn" */
  opening: string;
  groom: string;
  bride: string;
  /** "26 · 12 · 2026" */
  date: string;
  /** the big word of the last page, e.g. "Cảm ơn" */
  closingWord: string;
  /** the line under it */
  closing: string;
}

export interface SlideOptions {
  width: number;
  height: number;
  /** seconds a page with one photo stays; pages with more photos stay longer */
  perPhoto: number;
  /** seconds of the opening page */
  card: number;
  /** plays on a screen without end, instead of being saved as a video */
  loop?: boolean;
}

export interface SlidePhoto {
  src: string;
  /** width / height, when already known: the photo is then loaded only when its page comes */
  ar?: number;
}

export const FPS = 30;
const TURN = 1.2; // seconds one page takes to slide over the other
const LEAST = { loop: 600, video: 90 }; // seconds to fill, showing photos again if needed

interface Photo {
  src: string;
  /** ready to draw; only near its page */
  img: HTMLCanvasElement | null;
  busy: boolean;
  /** width / height */
  ar: number;
  /** where the people are, 0..1: kept in sight when the photo is cropped */
  fx: number;
  fy: number;
}
type Kind = "open" | "duo" | "trio" | "solo" | "close";
interface Slide {
  kind: Kind;
  pics: Photo[];
  dur: number;
  start: number;
  /** counts pages of the same kind: every other one is mirrored */
  n: number;
}
const ART = ["paper", "top", "corner", "side", "pin"] as const;

export interface Scene {
  theme: SlideTheme;
  text: SlideText;
  opt: SlideOptions;
  slides: Slide[];
  /** seconds; of the first round when it goes round without end */
  duration: number;
  /** the photos needed now and next, and the work of getting them ready one after another */
  near: Set<Photo>;
  queue: Promise<void>;
  art: Partial<Record<(typeof ART)[number], HTMLImageElement>>;
  /** the paper and the colour, drawn once at this size */
  paper: HTMLCanvasElement;
  colour: HTMLCanvasElement;
  layer: HTMLCanvasElement;
}

type Ctx = CanvasRenderingContext2D;
type Box = [x: number, y: number, w: number, h: number];

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const im = new Image();
    // the photos come from Supabase Storage, which allows any origin; without this the canvas could not be saved
    im.crossOrigin = "anonymous";
    im.onload = () => im.decode().then(() => ok(im), () => ok(im));
    im.onerror = () => fail(new Error(`Không tải được ảnh: ${src}`));
    im.src = src;
  });

/** Width over height, known from the first bytes of the file. The rest goes on loading and is there when needed. */
export const loadShape = (src: string, first = false) =>
  new Promise<number>((ok, fail) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.setAttribute("fetchpriority", first ? "high" : "low");
    let timer = 0;
    const look = () => {
      if (!im.naturalWidth) return;
      window.clearInterval(timer);
      ok(im.naturalWidth / im.naturalHeight);
    };
    im.onload = look;
    im.onerror = () => {
      window.clearInterval(timer);
      fail(new Error(`Không tải được ảnh: ${src}`));
    };
    im.src = src;
    timer = window.setInterval(look, 30);
  });

const loadArt = async (theme: SlideTheme) => {
  const art: Scene["art"] = {};
  await Promise.all(
    ART.map(async (k) => {
      const src = theme[k];
      if (src) art[k] = await loadImage(src).catch(() => undefined);
    }),
  );
  return art;
};

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

// ---------- getting ready ----------

/** How bright the photo is, and roughly where the faces are: the middle of the skin-coloured parts. */
const study = (im: HTMLImageElement) => {
  const W = 48;
  const H = Math.max(8, Math.round((W * im.naturalHeight) / im.naturalWidth));
  const c = canvas(W, H);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(im, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  let sum = 0;
  let light = 0;
  let seen = 0;
  let sx = 0;
  let sy = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
      // the strongest channel: a red backdrop is not a dark photo
      const mid = Math.exp(-(((x / W - 0.5) / 0.3) ** 2) - ((y / H - 0.5) / 0.3) ** 2);
      light += (mid * Math.max(r, g, b)) / 255;
      seen += mid;
      const skin = r > 110 && g > 65 && b > 45 && r - g > 12 && r - g < 85 && g - b > 2 && g - b < 60;
      if (!skin) continue;
      // people stand near the middle, faces in the upper part
      const k = Math.exp(-(((x / W - 0.5) / 0.3) ** 2)) * Math.exp(-(((y / H - 0.38) / 0.3) ** 2));
      sum += k;
      sx += k * x;
      sy += k * y;
    }
  light /= seen;
  if (sum < W * H * 0.004) return { light, fx: 0.5, fy: 0.42 };
  return { light, fx: clamp(sx / sum / W, 0.3, 0.7), fy: clamp(sy / sum / H, 0.25, 0.6) };
};

const DARK = 0.42;
/** The photo at the size it is needed, with a touch of warm light over it so that all of them belong together. */
const develop = async (p: Photo, opt: SlideOptions) => {
  const im = await loadImage(p.src);
  // large enough for the largest place it can get
  const [w, h] = opt.width > opt.height ? [opt.width * (wide(p) ? 1 : 0.56), opt.height] : [opt.width, opt.height * (wide(p) ? 0.64 : 1)];
  const k = Math.min(1, Math.max(w / im.naturalWidth, h / im.naturalHeight) * 1.12);
  const img = canvas(im.naturalWidth * k, im.naturalHeight * k);
  const ctx = img.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(im, 0, 0, img.width, img.height);
  ctx.globalCompositeOperation = "soft-light";
  ctx.fillStyle = "rgba(255,176,96,.22)";
  ctx.fillRect(0, 0, img.width, img.height);
  const { light, fx, fy } = study(im);
  if (light < DARK) {
    // a dark photo looks like a hole in the page: let some light in
    const own = canvas(img.width, img.height);
    own.getContext("2d")!.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = clamp((DARK - light) * 5, 0, 0.9);
    ctx.drawImage(own, 0, 0);
  }
  Object.assign(p, { img, fx, fy });
};

const wide = (p: Photo) => p.ar > 1.15;

/** One round after another of the photos: first in the couple's order, then each time next to different ones. */
const rounds = (story: Photo[], all: Photo[]) => {
  const n = all.length;
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  let step = Math.max(1, Math.round(n * 0.38));
  while (gcd(step, n) > 1) step++;
  let r = 0;
  const pile: Photo[] = [];
  /** the next photo that will do, left out of the pile; if possible none of `recent` */
  return (page: Photo[], recent: Photo[], will: (p: Photo) => boolean = () => true) => {
    while (pile.length < Math.max(8, n)) {
      pile.push(...(r === 0 ? story : all.map((_, i) => all[(r + i * step) % n])));
      r++;
    }
    const ok = (p: Photo) => will(p) && !page.includes(p);
    let i = pile.findIndex((p) => ok(p) && !recent.includes(p));
    if (i < 0) i = pile.findIndex(ok);
    return i < 0 ? undefined : pile.splice(i, 1)[0];
  };
};

/** how many photos the next pages take, over and over */
const RHYTHM = { wide: { wide: [1, 1, 2], tall: [2, 3, 1] }, tall: { wide: [2, 3], tall: [3, 1, 2] } };

/** Deals the photos out over the pages. */
const plan = (photos: Photo[], opt: SlideOptions) => {
  const screen = opt.width > opt.height ? "wide" : "tall";
  const slides: Slide[] = [];
  const count: Partial<Record<Kind, number>> = {};
  let t = 0;
  const add = (kind: Kind, pics: Photo[], dur: number) => {
    const n = (count[kind] = (count[kind] ?? -1) + 1);
    slides.push({ kind, pics, dur: dur + TURN, start: t, n });
    t += dur;
  };

  add("open", photos.slice(0, 1), opt.card);
  if (photos.length) {
    // a video keeps the last photo for its last page
    const kept = !opt.loop && photos.length > 3 ? 1 : 0;
    const story = photos.length > 1 ? photos.slice(1, photos.length - kept) : photos;
    const next = rounds(story, photos);
    const unseen = new Set(story);
    const turn = { wide: 0, tall: 0 };
    const least = opt.loop ? LEAST.loop : LEAST.video;
    // the round ends on photos other than those it begins with again
    const joins = () => photos.length < 8 || !slides[slides.length - 1].pics.some((p) => slides[1].pics.includes(p));
    for (let extra = 0; unseen.size || t < least || (opt.loop && !joins() && extra++ < 6); ) {
      const recent = slides.slice(photos.length < 10 ? -1 : -2).flatMap((s) => s.pics);
      const first = next([], recent)!;
      const pics = [first];
      const form = wide(first) ? "wide" : "tall";
      const beat = RHYTHM[screen][form];
      const size = beat[turn[form]++ % beat.length];
      while (pics.length < size) {
        // photos of one shape go together; the small places of an upright trio are upright
        const wanted = screen === "tall" && size === 3 ? false : wide(first);
        const p = next(pics, recent, (q) => wide(q) === wanted);
        if (!p) break;
        pics.push(p);
      }
      // the only photo of its shape
      const other = pics.length < Math.min(2, size) && next(pics, recent);
      if (other) pics.push(other);
      pics.forEach((p) => unseen.delete(p));
      add(pics.length === 3 ? "trio" : pics.length === 1 && form === screen ? "solo" : "duo", pics, opt.perPhoto + (pics.length - 1) * 0.8);
    }
  }
  if (!opt.loop) add("close", photos.slice(photos.length > 3 ? -1 : 0).slice(0, 1), opt.card + 0.8);
  return { slides, duration: opt.loop ? t : t + TURN };
};

/** a plain colour made to look like paper: the template's grain, light falling from the upper left */
const paint = (colour: string, sc: { opt: SlideOptions; art: Scene["art"] }, grain: GlobalCompositeOperation, light: string, shade: string) => {
  const { width: w, height: h } = sc.opt;
  const c = canvas(w, h);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, w, h);
  if (sc.art.paper) {
    const pat = ctx.createPattern(sc.art.paper, "repeat")!;
    pat.setTransform(new DOMMatrix().scale((900 * unit(sc.opt)) / sc.art.paper.naturalWidth));
    ctx.globalCompositeOperation = grain;
    ctx.globalAlpha = grain === "multiply" ? 0.5 : 1;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  const g = ctx.createRadialGradient(w * 0.25, h * 0.15, 0, w * 0.25, h * 0.15, Math.hypot(w, h));
  g.addColorStop(0, light);
  g.addColorStop(0.45, "rgba(255,210,150,0)");
  g.addColorStop(1, shade);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  return c;
};

/** one design pixel: the pages are laid out for 1920 × 1080, or 1080 × 1920 upright */
const unit = ({ width: w, height: h }: SlideOptions) => (w > h ? Math.min(w / 1920, h / 1080) : Math.min(w / 1080, h / 1920));

export const buildScene = async (theme: SlideTheme, text: SlideText, list: SlidePhoto[], opt: SlideOptions): Promise<Scene> => {
  const [art, photos] = await Promise.all([
    loadArt(theme),
    Promise.all(
      list.map(
        async ({ src, ar }, i): Promise<Photo> => ({ src, ar: ar ?? (await loadShape(src, !i)), img: null, busy: false, fx: 0.5, fy: 0.42 }),
      ),
    ),
  ]);
  return {
    theme,
    text,
    opt,
    ...plan(photos, opt),
    near: new Set(),
    queue: Promise.resolve(),
    art,
    paper: paint(theme.bg, { opt, art }, "source-over", "rgba(255,255,255,.35)", "rgba(246,150,84,.30)"),
    colour: paint(theme.panel, { opt, art }, "multiply", "rgba(255,150,60,.30)", "rgba(110,0,0,.22)"),
    layer: canvas(opt.width, opt.height),
  };
};

// ---------- moving ----------

/** quick start, long gentle stop */
const settle = (x: number) => 1 - (1 - clamp(x, 0, 1)) ** 4;
const glide = (x: number) => {
  const k = clamp(x, 0, 1);
  return k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
};

type Side = "left" | "right" | "up" | "down";
/** the part of the box already uncovered, k 0..1, moving towards `to` */
const uncovered = ([x, y, w, h]: Box, to: Side, k: number): Box =>
  to === "right" ? [x, y, w * k, h] : to === "left" ? [x + w * (1 - k), y, w * k, h] : to === "down" ? [x, y, w, h * k] : [x, y + h * (1 - k), w, h * k];

interface Page {
  ctx: Ctx;
  sc: Scene;
  /** seconds since the page began, and how long it stays */
  t: number;
  dur: number;
  W: number;
  H: number;
  u: number;
}

// ---------- photos ----------

/** The photo filling the box: uncovered towards `to` after `wait` seconds, then drifting slowly all the while. */
const photo = (pg: Page, p: Photo | undefined, box: Box, to: Side, wait = 0, drift = 1) => {
  if (!p?.img) return;
  const { ctx, t, dur } = pg;
  const k = settle((t - wait) / 1.5);
  if (k <= 0) return;
  const [x, y, w, h] = box;
  const cut = uncovered(box, to, k);
  ctx.save();
  ctx.beginPath();
  ctx.rect(...cut);
  ctx.clip();
  const life = clamp(t / dur, 0, 1);
  const z = (1.2 - 0.12 * k) * (1 - 0.055 * (drift > 0 ? life : 1 - life));
  const s = Math.max(w / p.img.width, h / p.img.height) * z;
  const [iw, ih] = [p.img.width * s, p.img.height * s];
  const at = (room: number, f: number, size: number, full: number) => clamp(size / 2 - f * full, -room, 0);
  const sway = drift * (life - 0.5) * 0.03;
  ctx.drawImage(p.img, x + at(iw - w, p.fx, w, iw) + clamp(sway * w, -(iw - w) / 2, (iw - w) / 2) * 0.5, y + at(ih - h, p.fy + 0.06, h, ih), iw, ih);
  ctx.restore();
};

/** A photo laid on the page, in the template's kind of frame: plain, under an arch, or printed with a white edge. */
const laid = (pg: Page, p: Photo | undefined, [x, y, w, h]: Box, to: Side, wait: number, drift: number, edged = false) => {
  if (!p?.img) return;
  const { ctx, sc, u, t, dur } = pg;
  const k = settle((t - wait) / 1.5);
  if (k <= 0) return;
  // nearer things move more: the page has some depth
  const float = drift * (0.5 - clamp(t / dur, 0, 1)) * 34 * u;
  const { frame } = sc.theme;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2 + float);
  if (frame === "print") ctx.rotate(((drift > 0 ? -2.2 : 2.6) * Math.PI) / 180);
  const cut = uncovered([-w / 2, -h / 2, w, h], to, k);
  ctx.shadowColor = `rgba(110,40,15,${0.34 * k})`;
  ctx.shadowBlur = 46 * u;
  ctx.shadowOffsetY = 20 * u;
  ctx.fillStyle = "#fffaf0";
  ctx.beginPath();
  if (frame === "arch") {
    const r = w / 2;
    ctx.moveTo(-r, h / 2);
    ctx.lineTo(-r, -h / 2 + r);
    ctx.arc(0, -h / 2 + r, r, Math.PI, 0);
    ctx.lineTo(r, h / 2);
    ctx.closePath();
    ctx.globalAlpha = Math.min(1, k * 1.4);
  } else ctx.rect(...cut);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.clip();
  const print = frame === "print";
  const edge = print ? 20 * u : edged && frame === "plain" ? 12 * u : 0;
  photo({ ...pg, t: frame === "arch" ? t : 1e3 }, p, [-w / 2 + edge, -h / 2 + edge, w - 2 * edge, h - 2 * edge - (print ? 52 * u : 0)], to, frame === "arch" ? wait : 0, drift);
  ctx.restore();
  if (frame === "print" && sc.art.pin) {
    const pw = 84 * u;
    ctx.save();
    ctx.globalAlpha = settle((t - wait - 0.8) / 0.8);
    ctx.drawImage(sc.art.pin, x + w - pw * 0.8, y - pw * 0.4 + float, pw, (pw * sc.art.pin.naturalHeight) / sc.art.pin.naturalWidth);
    ctx.restore();
  }
};

/** the photo's own shape, kept within what a page can take */
const shape = (p: Photo | undefined, min: number, max: number, frame?: Frame) => clamp(p?.ar ?? 0.8, min, frame === "arch" ? 0.72 : max);

// ---------- words ----------

interface Words {
  size: number;
  font: string;
  colour: string;
  weight?: number;
  align?: CanvasTextAlign;
  spacing?: number;
  max?: number;
}
const setFont = (ctx: Ctx, o: Words, size: number) => {
  ctx.font = `${o.weight ?? 400} ${size}px "${o.font}"`;
  if ("letterSpacing" in ctx) (ctx as { letterSpacing: string }).letterSpacing = `${((o.spacing ?? 0) * size) / o.size}px`;
};
/** the size at which the words fit */
const fit = (ctx: Ctx, s: string, o: Words) => {
  setFont(ctx, o, o.size);
  const w = ctx.measureText(s).width;
  return o.max && w > o.max ? (o.size * o.max) / w : o.size;
};
/** One line, rising into place from behind its own baseline. */
const say = (pg: Page, s: string, x: number, y: number, wait: number, o: Words) => {
  const { ctx, t, W } = pg;
  const k = settle((t - wait) / 1.3);
  if (k <= 0 || !s) return;
  const size = fit(ctx, s, o);
  ctx.save();
  setFont(ctx, o, size);
  ctx.beginPath();
  ctx.rect(-W, y - size * 1.35, W * 3, size * 1.85);
  ctx.clip();
  ctx.globalAlpha = Math.min(1, k * 1.6);
  ctx.textAlign = o.align ?? "left";
  ctx.fillStyle = o.colour;
  ctx.fillText(s, x, y + (1 - k) * size * 1.1);
  ctx.restore();
};
/** a thin line drawn from one end to the other */
const rule = (pg: Page, x: number, y: number, len: number, wait: number, colour: string) => {
  pg.ctx.fillStyle = colour;
  pg.ctx.fillRect(x, y, len * settle((pg.t - wait) / 1.4), Math.max(1, 2 * pg.u));
};

const art = (pg: Page, im: HTMLImageElement | undefined, cx: number, top: number, w: number, wait: number, turn = 0) => {
  if (!im) return;
  const { ctx, t } = pg;
  const k = settle((t - wait) / 1.6);
  ctx.save();
  ctx.globalAlpha = k;
  ctx.translate(cx, top);
  ctx.rotate(turn);
  ctx.drawImage(im, -w / 2, (1 - k) * -30 * pg.u, w, (w * im.naturalHeight) / im.naturalWidth);
  ctx.restore();
};

// ---------- pages ----------

const names = (pg: Page, x: number, y: number, size: number, max: number, indent: number) => {
  const { theme, text } = pg.sc;
  const o: Words = { size, font: theme.title, weight: theme.titleWeight ?? 500, colour: theme.panelInk, max };
  // both names at one size
  o.size = Math.min(fit(pg.ctx, text.groom, o), fit(pg.ctx, text.bride, { ...o, max: max - indent }));
  say(pg, text.groom, x, y, 0.55, o);
  say(pg, "&", x + indent * 0.36, y + o.size * 1.18, 0.75, { size: o.size * 0.92, font: theme.script, colour: theme.panelAccent, align: "center" });
  say(pg, text.bride, x + indent, y + o.size * 1.18, 0.8, o);
};
const small = (pg: Page, size: number, colour: string, max?: number): Words => ({ size: size * pg.u, font: pg.sc.theme.body, weight: 500, colour, spacing: 0.16 * size * pg.u, max });

const openPage = (pg: Page, s: Slide) => {
  const { ctx, sc, W, H, u } = pg;
  const { theme, text } = sc;
  const [p] = s.pics;
  ctx.drawImage(sc.colour, 0, 0);
  if (W > H) {
    const cut = !p ? W : wide(p) ? W * 0.47 : W * 0.56;
    photo(pg, p, [cut, 0, W - cut, H], "left", 0.1);
    const x = W * 0.06;
    const max = p ? cut - W * 0.105 : W * 0.6;
    // everything in the upper part: at a party, flowers or guests often stand in front of the lower corners of the screen
    say(pg, text.opening.toUpperCase(), x, H * 0.15, 0.4, small(pg, 36, theme.panelInk, max));
    if (text.date) rule(pg, x, H * 0.23 - 10 * u, W * 0.04, 0.55, theme.panelAccent);
    say(pg, text.date, x + W * 0.052, H * 0.23, 0.55, small(pg, 42, theme.panelInk, max - W * 0.052));
    names(pg, x, H * 0.5, 210 * u, max, W * 0.085);
    return;
  }
  const cut = p ? H * 0.64 : H * 0.3;
  photo(pg, p, [0, 0, W, cut], "down", 0.1);
  const x = W * 0.09;
  const room = H - cut;
  const size = Math.min(150 * u * 1.12, room * 0.24);
  say(pg, text.opening.toUpperCase(), x, cut + room * 0.17, 0.4, small(pg, 34, theme.panelInk, W * 0.8));
  names(pg, x, cut + room * 0.17 + size * 1.25, size, W * 0.82, W * 0.15);
  if (text.date) rule(pg, x, H - room * 0.13 - 9 * u, W * 0.12, 1.1, theme.panelAccent);
  say(pg, text.date, x + W * 0.15, H - room * 0.13, 1.1, small(pg, 42, theme.panelInk, W * 0.66));
};

const closePage = (pg: Page, s: Slide) => {
  const { ctx, sc, W, H, u } = pg;
  const { theme, text } = sc;
  const [p] = s.pics;
  ctx.drawImage(sc.colour, 0, 0);
  const land = W > H;
  const cut = land ? W * 0.44 : H * 0.44;
  if (land) photo(pg, p, [0, 0, p ? cut : 0, H], "right", 0.1, -1);
  else photo(pg, p, [0, cut, W, H - cut], "up", 0.1, -1);
  corner(pg, land ? "right" : "");
  const cx = land ? (p ? (cut + W) / 2 : W / 2) : W / 2;
  const top = land || !p ? H * 0.5 : cut * 0.52;
  const max = land ? W * 0.44 : W * 0.84;
  const word = Math.min((land ? 270 : 230) * u, cut * 0.4);
  say(pg, text.closingWord, cx, top, 0.5, { size: word, font: theme.script, colour: theme.panelInk, align: "center", max });
  say(pg, text.closing, cx, top + word * 0.52, 0.85, { ...small(pg, 40, theme.panelInk, max), spacing: 0, align: "center" });
  say(pg, `${text.groom} & ${text.bride}`, cx, top + word * 0.52 + 104 * u, 1.05, {
    size: 58 * u, font: theme.title, weight: theme.titleWeight, colour: theme.panelAccent, align: "center", max: max * (sc.art.corner ? 0.72 : 1),
  });
};

/** Mirrors a box left to right on every other page. */
const flip = (pg: Page, [x, y, w, h]: Box, on: boolean): Box => (on ? [pg.W - x - w, y, w, h] : [x, y, w, h]);

const duoPage = (pg: Page, s: Slide) => {
  const { ctx, sc, W, H, u } = pg;
  const mirror = s.n % 2 === 1;
  const [a, b] = s.pics;
  ctx.drawImage(sc.paper, 0, 0);
  const block: Box = flip(pg, W > H ? [W * 0.64, 0, W * 0.36, H] : [W * 0.5, 0, W * 0.5, H], mirror);
  const k = settle((pg.t - 0.05) / 1.3);
  const cut = uncovered(block, "up", k);
  if (cut[3] > 1) ctx.drawImage(sc.colour, ...cut, ...cut);
  const { frame } = sc.theme;
  const { theme, text } = sc;
  if (W > H) {
    const fa = shape(a, 0.62, 1.5, frame);
    const fb = shape(b, 0.62, 1.5, frame);
    // a photo by itself runs off the top and the bottom, unless it has a frame
    const bleed = !b && frame === "plain" && !!a && !wide(a);
    const aw = Math.min(H * (bleed ? 1 : 0.84) * fa, W * 0.5);
    const ah = bleed ? H : aw / fa;
    const bw = Math.min(H * 0.6 * fb, W * 0.36);
    const bh = bw / fb;
    // it reaches over the colour, with the names beside it
    const ax = Math.max(W * 0.07, W * (b ? 0.54 : 0.68) - aw);
    const lap = frame === "arch" ? -56 * u : 70 * u;
    corner(pg, mirror ? "right" : "left");
    if (ax > W * 0.13) {
      const cx = mirror ? W - ax / 2 : ax / 2;
      const { side, top } = sc.art;
      art(pg, side, cx, -70 * u, Math.min(330 * u, ax * 0.95), 0.3, Math.sin(pg.t * 1.3) * 0.025);
      if (top) art(pg, top, cx, H * 0.1, Math.min(300 * u, ax * 0.6, (150 * u * top.naturalWidth) / top.naturalHeight), 0.5);
    }
    if (bleed) photo(pg, a, flip(pg, [ax, 0, aw, H], mirror), mirror ? "left" : "right", 0.3);
    else laid(pg, a, flip(pg, [ax, b ? H * 0.08 : (H - ah) / 2, aw, ah], mirror), mirror ? "left" : "right", 0.3, 1);
    laid(pg, b, flip(pg, [Math.min(ax + aw - lap, W * 0.95 - bw), H * 0.95 - bh, bw, bh], mirror), "up", 0.65, -1, true);
    const o: Words = { size: (b ? 62 : 84) * u, font: theme.title, weight: theme.titleWeight, colour: theme.panelInk, max: W * 0.27, align: b ? (mirror ? "left" : "right") : "center" };
    o.size = Math.min(fit(ctx, text.groom, o), fit(ctx, `& ${text.bride}`, o));
    const tx = b ? W * 0.95 : (Math.max(W * 0.68, ax + aw) + W) / 2;
    const ty = b ? H * 0.08 + 30 * u : H * 0.5 - o.size * 0.3;
    say(pg, text.groom, mirror ? W - tx : tx, ty, 1, o);
    say(pg, `& ${text.bride}`, mirror ? W - tx : tx, ty + o.size * 1.18, 1.1, o);
    return;
  }
  if (!b) {
    const w = W * 0.86;
    const h = w / shape(a, 0.72, 1.5);
    corner(pg, mirror ? "right" : "left");
    laid(pg, a, [W * 0.07, (H - h) / 2, w, h], mirror ? "left" : "right", 0.3, 1);
    return;
  }
  const aw = W * 0.74;
  const ah = Math.min(aw / shape(a, 0.72, 1.3), H * 0.52);
  const bw = W * 0.56;
  const bh = Math.min(bw / shape(b, 0.72, 1.3), H * 0.4);
  corner(pg, mirror ? "right" : "left");
  laid(pg, a, flip(pg, [W * 0.07, H * 0.08, aw, ah], mirror), mirror ? "left" : "right", 0.3, 1);
  laid(pg, b, flip(pg, [W * 0.93 - bw, H * 0.93 - bh, bw, bh], mirror), "up", 0.65, -1, true);
  const o: Words = { size: 58 * u, font: theme.title, weight: theme.titleWeight, colour: theme.ink, max: W * 0.27, align: mirror ? "right" : "left" };
  o.size = Math.min(fit(ctx, text.groom, o), fit(ctx, `& ${text.bride}`, o));
  const tx = mirror ? W * 0.93 : W * 0.07;
  const ty = H * 0.93 - (sc.art.corner ? bh - 40 * u : o.size * 1.3);
  say(pg, text.groom, tx, ty, 1, o);
  say(pg, `& ${text.bride}`, tx, ty + o.size * 1.18, 1.1, o);
};

/** the template's flowers in a lower corner of the paper */
const corner = (pg: Page, side: "left" | "right" | "") => {
  const im = pg.sc.art.corner;
  if (!im || !side) return;
  const { ctx, W, H, u, t } = pg;
  const w = 430 * u;
  ctx.save();
  ctx.globalAlpha = settle((t - 0.5) / 1.6);
  // drawn for the upper right: turned round for the lower left, then mirrored for the lower right
  if (side === "left") {
    ctx.translate(0, H);
    ctx.rotate(Math.PI);
    ctx.drawImage(im, -w, 0, w, (w * im.naturalHeight) / im.naturalWidth);
  } else {
    ctx.translate(W, H);
    ctx.scale(1, -1);
    ctx.drawImage(im, -w, 0, w, (w * im.naturalHeight) / im.naturalWidth);
  }
  ctx.restore();
};

const trioPage = (pg: Page, s: Slide) => {
  const { ctx, sc, W, H, u } = pg;
  ctx.drawImage(sc.colour, 0, 0);
  const g = 12 * u;
  const mirror = s.n % 2 === 1;
  if (W > H) {
    // the middle one wider, or the first
    const parts = mirror ? [0.4, 0.3, 0.3] : [0.3, 0.4, 0.3];
    let x = 0;
    s.pics.forEach((p, i) => {
      const w = (W - 2 * g) * parts[i];
      photo(pg, p, [x, 0, w, H], i % 2 ? "up" : "down", 0.1 + i * 0.22, i % 2 ? -1 : 1);
      x += w + g;
    });
    return;
  }
  const big = H * 0.54;
  const half = (W - g) / 2;
  const [a, b, c] = s.pics;
  const [y1, y2] = mirror ? [H - big, 0] : [0, big + g];
  photo(pg, a, [0, y1, W, big], "right", 0.1, 1);
  photo(pg, b, [0, y2, half, H - big - g], mirror ? "down" : "up", 0.32, -1);
  photo(pg, c, [half + g, y2, half, H - big - g], mirror ? "down" : "up", 0.54, 1);
};

const soloPage = (pg: Page, s: Slide) => {
  const { ctx, sc, W, H, u } = pg;
  const { theme, text } = sc;
  ctx.drawImage(sc.colour, 0, 0);
  photo(pg, s.pics[0], [0, 0, W, H], s.n % 2 ? "left" : "right", 0, s.n % 2 ? -1 : 1);
  // now and then the names, for guests who came in late
  if (s.n % 3 !== 1) return;
  const g = ctx.createLinearGradient(0, H, 0, H - 420 * u);
  g.addColorStop(0, `rgba(84,22,8,${0.62 * settle((pg.t - 0.6) / 1.4)})`);
  g.addColorStop(1, "rgba(84,22,8,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, H - 420 * u, W, 420 * u);
  say(pg, `${text.groom} & ${text.bride}`, W * 0.05, H - 84 * u, 0.9, { size: 76 * u, font: theme.title, weight: theme.titleWeight, colour: theme.panelInk, max: W * 0.8 });
};

const PAGES = { open: openPage, duo: duoPage, trio: trioPage, solo: soloPage, close: closePage };

/** warm light passing over the lens, brighter as a page turns */
const sunlight = (ctx: Ctx, sc: Scene, time: number, turning: number) => {
  const { width: W, height: H } = sc.opt;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const spots = [
    [0.12 + 0.1 * Math.sin(time * 0.21), 0.02, "255,130,30", 0.13 + 0.3 * turning],
    [0.95 + 0.06 * Math.sin(time * 0.17 + 2), 0.85, "255,90,30", 0.08 + 0.25 * turning],
  ] as const;
  for (const [x, y, rgb, a] of spots) {
    const g = ctx.createRadialGradient(W * x, H * y, 0, W * x, H * y, Math.max(W, H) * 0.5);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
};

/** Where the show is at `time` seconds: the page, the one before it, and how long the page has been there. */
const locate = (sc: Scene, time: number) => {
  const { slides, duration, opt } = sc;
  const again = !!opt.loop && slides.length > 1 && time >= duration;
  const from = again ? slides[1].start : 0;
  const t = again ? from + ((time - from) % (duration - from)) : time;
  let i = slides.length - 1;
  while (i > 0 && t < slides[i].start) i--;
  const since = t - slides[i].start;
  const prev = again && i === 1 ? slides[slides.length - 1] : slides[i - 1];
  return { t, i, since, prev: prev && since < TURN ? prev : undefined };
};

/** `time` within the first round */
export const lap = (sc: Scene, time: number) => locate(sc, time).t;

/**
 * Gets the photos ready for `time` and the pages after it, and lets go of the others. Null when the frame can be
 * drawn; otherwise wait for the promise and ask again.
 */
export const want = (sc: Scene, time: number): Promise<void> | null => {
  const { slides, opt } = sc;
  const { i, prev } = locate(sc, time);
  const now = [...(prev?.pics ?? []), ...slides[i].pics];
  const after = (n: number) => slides[i + n] ?? (opt.loop ? slides[i + n - slides.length + 1] : undefined);
  const near = new Set([...now, ...(after(1)?.pics ?? []), ...(after(2)?.pics ?? [])]);
  for (const p of sc.near) if (!near.has(p)) p.img = null;
  sc.near = near;
  for (const p of near) {
    if (p.img || p.busy) continue;
    p.busy = true;
    sc.queue = sc.queue
      .then(() => (sc.near.has(p) ? develop(p, opt) : undefined))
      // a photo that cannot be read leaves its place empty rather than stopping the show
      .catch(() => void (p.img = canvas(1, 1)))
      .then(() => {
        p.busy = false;
        if (!sc.near.has(p)) p.img = null;
      });
  }
  return now.every((p) => p.img) ? null : sc.queue;
};

/** draws the frame at `time` seconds */
export const drawFrame = (ctx: Ctx, sc: Scene, time: number) => {
  const { slides, opt, layer } = sc;
  const { width: W, height: H } = opt;
  const { i, since, prev } = locate(sc, time);
  const page = (c: Ctx, s: Slide, t: number) => {
    c.textBaseline = "alphabetic";
    PAGES[s.kind]({ ctx: c, sc, t, dur: s.dur, W, H, u: unit(opt) }, s);
  };
  const k = prev ? glide(since / TURN) : 1;
  ctx.globalAlpha = 1;
  if (!prev || k >= 1) page(ctx, slides[i], since);
  else {
    // the new page slides over the old one, which gives way at a third of the speed
    const sideways = i % 2 === 1;
    const lctx = layer.getContext("2d")!;
    page(lctx, prev, prev.dur - TURN + since);
    ctx.drawImage(layer, sideways ? -W * k * 0.33 : 0, sideways ? 0 : -H * k * 0.33);
    page(lctx, slides[i], since);
    const at = (1 - k) * (sideways ? W : H);
    ctx.save();
    ctx.shadowColor = "rgba(90,25,10,.45)";
    ctx.shadowBlur = 60 * unit(opt);
    ctx.drawImage(layer, sideways ? at : 0, sideways ? 0 : at);
    ctx.restore();
  }
  sunlight(ctx, sc, time, k < 1 ? Math.sin(Math.PI * k) : 0);
  // comes up from the template's colour, and goes back to it
  const edge = Math.min(time / 0.5, opt.loop ? 1 : sc.duration - time);
  if (edge < 1) {
    ctx.globalAlpha = 1 - Math.max(0, edge);
    ctx.drawImage(sc.colour, 0, 0);
    ctx.globalAlpha = 1;
  }
};
