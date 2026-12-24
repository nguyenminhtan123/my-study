// The wedding slideshow, drawn frame by frame on a canvas. The same drawing serves the live preview and the export
// (export.ts), so what is previewed is what is saved.
//
// It is laid out like the pages of a printed wedding album: photos that run off the edge take turns with pages of two
// or three photos of uneven size, against a block of the template's own bright colour; few words, set large. Each
// photo is uncovered from one side while it settles back into place, each page slides over the one before.
//
//   open   names and date on the colour, beside (above, on an upright screen) the first photo
//   duo    a large and a small photo on paper, the small one over the edge of the colour block
//   trio   three photos edge to edge
//   solo   one landscape photo all over a landscape screen
//   date   the day as a large number, with a photo
//   close  "Cảm ơn", mirrored from the opening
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
}

export const FPS = 30;
const TURN = 1.2; // seconds one page takes to slide over the other

interface Photo {
  img: HTMLCanvasElement;
  /** width / height */
  ar: number;
  /** where the people are, 0..1: kept in sight when the photo is cropped */
  fx: number;
  fy: number;
  /** how bright its middle is, 0..1 */
  light: number;
}
type Kind = "open" | "duo" | "trio" | "solo" | "date" | "close";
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
  duration: number;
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
const developed = (im: HTMLImageElement, opt: SlideOptions): Photo => {
  const k = Math.min(1, (Math.max(opt.width, opt.height) * 1.1) / Math.min(im.naturalWidth, im.naturalHeight));
  const img = canvas(im.naturalWidth * k, im.naturalHeight * k);
  const ctx = img.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(im, 0, 0, img.width, img.height);
  ctx.globalCompositeOperation = "soft-light";
  ctx.fillStyle = "rgba(255,176,96,.22)";
  ctx.fillRect(0, 0, img.width, img.height);
  const seen = study(im);
  if (seen.light < DARK) {
    // a dark photo looks like a hole in the page: let some light in
    const own = canvas(img.width, img.height);
    own.getContext("2d")!.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = clamp((DARK - seen.light) * 5, 0, 0.9);
    ctx.drawImage(own, 0, 0);
    ctx.globalAlpha = 1;
  }
  return { img, ar: im.naturalWidth / im.naturalHeight, ...seen };
};

const wide = (p: Photo) => p.ar > 1.15;

/** Deals the photos out over the pages. With few photos the date and the last page show an earlier one again. */
const plan = (photos: Photo[], opt: SlideOptions, dated: boolean) => {
  const landscape = opt.width > opt.height;
  const rest = photos.slice(1);
  const spare = rest.length > 2 ? rest.pop() : photos[0];
  const bright = rest.slice(-3).sort((a, b) => b.light - a.light)[0];
  const onDate = dated && rest.length > 2 ? rest.splice(rest.indexOf(bright), 1)[0] : photos[photos.length > 1 ? 1 : 0];
  const slides: Slide[] = [];
  const count: Partial<Record<Kind, number>> = {};
  const add = (kind: Kind, pics: (Photo | undefined)[], dur: number) => {
    const n = (count[kind] = (count[kind] ?? -1) + 1);
    slides.push({ kind, pics: pics.filter((p): p is Photo => !!p), dur: dur + TURN, start: 0, n });
  };

  add("open", [photos[0]], opt.card);
  let three = false;
  while (rest.length) {
    // on a landscape screen a landscape photo has the screen to itself
    let run = 0;
    while (run < rest.length && !(landscape && wide(rest[run]))) run++;
    let take: number = run === 0 ? 1 : Math.min(run, three ? 3 : 2);
    if (run - take === 1) take = take === 2 ? 3 : 2; // never leave one behind
    const pics = rest.splice(0, take);
    // an upright photo left on its own shares the page with the first one
    if (take === 1 && !(landscape && wide(pics[0]))) pics.push(photos[0]);
    const kind: Kind = pics.length === 1 ? "solo" : pics.length === 2 ? "duo" : "trio";
    add(kind, pics, opt.perPhoto + (take - 1) * 0.8);
    if (take > 1) three = take === 2;
    if (dated && !count.date && slides.length === 2) (add("date", [onDate], opt.perPhoto), (count.date = 1));
  }
  if (dated && !slides.some((s) => s.kind === "date")) add("date", [onDate], opt.perPhoto);
  add("close", [spare], opt.card + 0.8);

  let t = 0;
  for (const s of slides) {
    s.start = t;
    t += s.dur - TURN;
  }
  return { slides, duration: t + TURN };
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

const dayOf = (date: string) => {
  const m = date.match(/(\d{1,2})\D+(\d{1,2})\D+(\d{4})/);
  if (!m) return null;
  const [d, mo, y] = m.slice(1).map(Number);
  const week = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  return { day: String(d).padStart(2, "0"), month: `Tháng ${mo}`, year: String(y), week: week[new Date(Date.UTC(y, mo - 1, d)).getUTCDay()] };
};

export const buildScene = async (theme: SlideTheme, text: SlideText, photoUrls: string[], opt: SlideOptions): Promise<Scene> => {
  const art: Scene["art"] = {};
  await Promise.all(
    ART.map(async (k) => {
      const src = theme[k];
      if (src) art[k] = await loadImage(src).catch(() => undefined);
    }),
  );
  const photos = (await Promise.all(photoUrls.map(loadImage))).map((im) => developed(im, opt));
  return {
    theme,
    text,
    opt,
    ...plan(photos, opt, !!dayOf(text.date)),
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
  if (!p) return;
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
  if (!p) return;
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
    say(pg, text.opening.toUpperCase(), x, H * 0.18, 0.4, small(pg, 36, theme.panelInk, max));
    names(pg, x, H * 0.49, 210 * u, max, W * 0.085);
    if (text.date) rule(pg, x, H * 0.835 - 10 * u, W * 0.06, 1.1, theme.panelAccent);
    say(pg, text.date, x + W * 0.075, H * 0.835, 1.1, small(pg, 46, theme.panelInk, max - W * 0.075));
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
  if (W > H) {
    const ah = H * 0.84;
    const { frame } = sc.theme;
    const aw = Math.min(ah * shape(a, 0.62, 1.05, frame), W * 0.46);
    const bh = H * 0.6;
    const bw = Math.min(bh * shape(b, 0.62, 1.2, frame), W * 0.36);
    const ax = Math.max(W * 0.07, W * 0.54 - aw);
    const lap = frame === "arch" ? -56 * u : 70 * u;
    corner(pg, mirror ? "right" : "left");
    laid(pg, a, flip(pg, [ax, H * 0.08, aw, ah], mirror), mirror ? "left" : "right", 0.3, 1);
    laid(pg, b, flip(pg, [Math.min(ax + aw - lap, W * 0.95 - bw), H * 0.95 - bh, bw, bh], mirror), "up", 0.65, -1, true);
    const { theme, text } = sc;
    const tx = mirror ? W * 0.05 : W * 0.95;
    const o = { ...small(pg, 26, theme.panelInk, W * 0.27), align: (mirror ? "left" : "right") as CanvasTextAlign };
    say(pg, text.groom, tx, H * 0.08 + 30 * u, 1, { ...o, size: 62 * u, font: theme.title, weight: theme.titleWeight, spacing: 0 });
    say(pg, `& ${text.bride}`, tx, H * 0.08 + 102 * u, 1.1, { ...o, size: 62 * u, font: theme.title, weight: theme.titleWeight, spacing: 0 });
    return;
  }
  const aw = W * 0.74;
  const ah = Math.min(aw / shape(a, 0.72, 1.3), H * 0.52);
  const bw = W * 0.56;
  const bh = Math.min(bw / shape(b, 0.72, 1.3), H * 0.4);
  corner(pg, mirror ? "right" : "left");
  laid(pg, a, flip(pg, [W * 0.07, H * 0.08, aw, ah], mirror), mirror ? "left" : "right", 0.3, 1);
  laid(pg, b, flip(pg, [W * 0.93 - bw, H * 0.93 - bh, bw, bh], mirror), "up", 0.65, -1, true);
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
  const { ctx, sc, W, H } = pg;
  ctx.drawImage(sc.colour, 0, 0);
  photo(pg, s.pics[0], [0, 0, W, H], s.n % 2 ? "left" : "right", 0, s.n % 2 ? -1 : 1);
};

const datePage = (pg: Page, s: Slide) => {
  const { ctx, sc, W, H, u, t } = pg;
  const { theme, text } = sc;
  const d = dayOf(text.date)!;
  const [p] = s.pics;
  ctx.drawImage(sc.paper, 0, 0);
  const sway = Math.sin(t * 1.3) * 0.025;
  const number: Words = { size: 0, font: theme.title, weight: theme.titleWeight, colour: theme.panel };
  const line = (size: number): Words => ({ size: size * u, font: theme.title, weight: theme.titleWeight, colour: theme.ink });
  if (W > H) {
    const h = H * 0.8;
    const w = Math.min(h * shape(p, 0.66, 1.1, theme.frame), W * 0.37);
    corner(pg, "left");
    if (sc.art.side) art(pg, sc.art.side, W * 0.2, -90 * u, 330 * u, 0.3, sway);
    laid(pg, p, [W * 0.93 - w, H * 0.1, w, h], "left", 0.3, 1);
    const x = W * 0.09;
    if (sc.art.top) art(pg, sc.art.top, x + 190 * u, H * 0.1, Math.min(300 * u, (150 * u * sc.art.top.naturalWidth) / sc.art.top.naturalHeight), 0.4);
    const o = { ...number, size: 600 * u, max: W * 0.25 };
    o.size = fit(ctx, d.day, o);
    say(pg, d.day, x, H * 0.5 + o.size * 0.32, 0.35, o);
    setFont(ctx, o, o.size);
    const nx = x + ctx.measureText(d.day).width + 50 * u;
    const max = W * 0.93 - w - nx - 80 * u;
    const big = { ...line(104), max };
    big.size = fit(ctx, d.month, big);
    say(pg, d.month, nx, H * 0.45, 0.6, big);
    say(pg, d.year, nx, H * 0.45 + 112 * u, 0.72, big);
    rule(pg, nx, H * 0.45 + 152 * u, Math.min(150 * u, max), 0.95, theme.accent);
    say(pg, d.week, nx, H * 0.45 + 226 * u, 0.95, { ...small(pg, 44, theme.muted, max), spacing: 0 });
    return;
  }
  const w = W * 0.72;
  const h = Math.min(w / shape(p, 0.72, 1.2), H * 0.5);
  if (sc.art.side) art(pg, sc.art.side, W * 0.84, -90 * u, 320 * u, 0.3, sway);
  corner(pg, "right");
  laid(pg, p, [W * 0.07, H * 0.93 - h, w, h], "up", 0.4, 1);
  const o = { ...number, size: Math.min(620 * u, H * 0.34), max: W * 0.46 };
  o.size = fit(ctx, d.day, o);
  // midway between the top and the photo
  const y = (H * 0.94 - h) / 2 + o.size * 0.3;
  say(pg, d.day, W * 0.06, y, 0.35, o);
  setFont(ctx, o, o.size);
  const nx = W * 0.06 + ctx.measureText(d.day).width + 36 * u;
  const max = W * 0.95 - nx;
  const big = { ...line(94), max };
  big.size = fit(ctx, d.month, big);
  say(pg, d.month, nx, y - 190 * u, 0.6, big);
  say(pg, d.year, nx, y - 88 * u, 0.72, big);
  say(pg, d.week, nx, y - 4 * u, 0.95, { ...small(pg, 42, theme.muted, max), spacing: 0 });
};

const PAGES = { open: openPage, duo: duoPage, trio: trioPage, solo: soloPage, date: datePage, close: closePage };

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

/** draws the frame at `time` seconds */
export const drawFrame = (ctx: Ctx, sc: Scene, time: number) => {
  const { slides, opt, layer } = sc;
  const { width: W, height: H } = opt;
  const page = (c: Ctx, s: Slide) => {
    c.textBaseline = "alphabetic";
    PAGES[s.kind]({ ctx: c, sc, t: time - s.start, dur: s.dur, W, H, u: unit(opt) }, s);
  };
  let i = slides.length - 1;
  while (i > 0 && time < slides[i].start) i--;
  const prev = slides[i - 1];
  const k = prev ? glide((time - slides[i].start) / TURN) : 1;
  ctx.globalAlpha = 1;
  if (k >= 1) page(ctx, slides[i]);
  else {
    // the new page slides over the old one, which gives way at a third of the speed
    const sideways = i % 2 === 1;
    const lctx = layer.getContext("2d")!;
    page(lctx, prev);
    ctx.drawImage(layer, sideways ? -W * k * 0.33 : 0, sideways ? 0 : -H * k * 0.33);
    page(lctx, slides[i]);
    const at = (1 - k) * (sideways ? W : H);
    ctx.save();
    ctx.shadowColor = "rgba(90,25,10,.45)";
    ctx.shadowBlur = 60 * unit(opt);
    ctx.drawImage(layer, sideways ? at : 0, sideways ? 0 : at);
    ctx.restore();
  }
  sunlight(ctx, sc, time, k < 1 ? Math.sin(Math.PI * k) : 0);
  // comes up from the template's colour, and goes back to it
  const edge = Math.min(time / 0.5, (sc.duration - time) / 1);
  if (edge < 1) {
    ctx.globalAlpha = 1 - Math.max(0, edge);
    ctx.drawImage(sc.colour, 0, 0);
    ctx.globalAlpha = 1;
  }
};
